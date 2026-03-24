const { sequelize } = require("../../config/db_config");

class NotificationService {

  // 1. Get booking details for notification payload
  async getBookingDetails(booking_id) {
    const [result] = await sequelize.query(
      `SELECT
         b.booking_id,
         b.booking_date,
         b.purpose,
         b.status,
         u.email                       AS requester_email,
         COALESCE(req.name, 'Unknown') AS requester_name,
         r.room_name,
         r.location,
         ts.slot_label                 AS time_slot,
         ts.start_time,
         ts.end_time
       FROM Bookings b
       INNER JOIN Users     u  ON b.user_id      = u.user_id
       INNER JOIN Rooms     r  ON b.room_id      = r.room_id
       INNER JOIN TimeSlots ts ON b.time_slot_id = ts.time_slot_id
       LEFT JOIN (
         SELECT teacher_id AS ref_id, name FROM Teachers
         UNION ALL
         SELECT ta_id,               name FROM TAs
       ) req ON req.ref_id = u.reference_id
       WHERE b.booking_id = ?`,
      { replacements: [booking_id] }
    );
    return result[0] || null;
  }

  // 2. Log a notification event (Sent or Failed)
  async logNotification(booking_id, notification_type, recipient_email, status, error_message = null) {
    const [result] = await sequelize.query(
      `INSERT INTO NotificationLogs
         (booking_id, notification_type, recipient_email, status, error_message, sent_at)
       VALUES (?, ?, ?, ?, ?, GETDATE())`,
      { replacements: [booking_id, notification_type, recipient_email, status, error_message] }
    );
    return result;
  }

  // 3. Get all notification logs for a booking
  async getNotificationLogs(booking_id) {
    const [result] = await sequelize.query(
      `SELECT
         nl.log_id,
         nl.notification_type,
         nl.recipient_email,
         nl.status,
         nl.error_message,
         nl.sent_at,
         b.booking_date,
         r.room_name,
         ts.slot_label                 AS time_slot,
         COALESCE(req.name, 'Unknown') AS recipient_name
       FROM NotificationLogs nl
       INNER JOIN Bookings   b  ON nl.booking_id  = b.booking_id
       INNER JOIN Rooms      r  ON b.room_id      = r.room_id
       INNER JOIN TimeSlots  ts ON b.time_slot_id = ts.time_slot_id
       LEFT  JOIN Users      u  ON u.email        = nl.recipient_email
       LEFT  JOIN (
         SELECT teacher_id AS ref_id, name FROM Teachers
         UNION ALL
         SELECT ta_id,               name FROM TAs
         UNION ALL
         SELECT user_id,             email FROM Users WHERE role = 'Admin'
       ) req ON req.ref_id = u.user_id
       WHERE nl.booking_id = ?
       ORDER BY nl.sent_at DESC`,
      { replacements: [booking_id] }
    );
    return result;
  }

  // 4. Get all failed notification logs pending retry
  async getFailedNotifications() {
    const [result] = await sequelize.query(
      `SELECT nl.log_id, nl.booking_id, nl.notification_type, nl.recipient_email
       FROM NotificationLogs nl
       WHERE nl.status = 'Failed'
         AND EXISTS (
           SELECT 1 FROM Bookings b
           WHERE b.booking_id = nl.booking_id
             AND b.status NOT IN ('Cancelled', 'Rejected')
         )
       ORDER BY nl.sent_at ASC`
    );
    return result;
  }

  // 5. Send booking request notification to Admin (triggered by UC-16)
  async sendBookingRequestEmail(booking_id) {
    const booking = await this.getBookingDetails(booking_id);
    if (!booking) {
      return { success: false, message: "Booking not found. Notification not sent." };
    }

    const [admins] = await sequelize.query(
      `SELECT email FROM Users WHERE role = 'Admin'`
    );
    if (!admins.length) {
      return { success: false, message: "No Admin found to notify." };
    }

    const adminEmails = admins.map(a => a.email);

    const payload = {
      to      : adminEmails,
      subject : `New Booking Request — ${booking.room_name} on ${booking.booking_date}`,
      body    : `Requester : ${booking.requester_name} (${booking.requester_email})
Room      : ${booking.room_name}, ${booking.location}
Date      : ${booking.booking_date}
Time Slot : ${booking.time_slot} (${booking.start_time} - ${booking.end_time})
Purpose   : ${booking.purpose}`,
    };

    try {
      // plug in real mailer here: await mailerService.send(payload);
      for (const email of adminEmails) {
        await this.logNotification(booking_id, "BookingRequest", email, "Sent");
      }
      return { success: true, message: "Admin notified of new booking request.", payload };

    } catch (err) {
      for (const email of adminEmails) {
        await this.logNotification(booking_id, "BookingRequest", email, "Failed", err.message);
      }
      return { success: false, message: "Notification delivery failed. Failure has been logged." };
    }
  }

  // 6. Send decision notification to Teacher/TA (triggered by UC-18)
  async sendDecisionEmail(booking_id, action) {
    const booking = await this.getBookingDetails(booking_id);
    if (!booking) {
      return { success: false, message: "Booking not found. Notification not sent." };
    }

    const payload = {
      to      : [booking.requester_email],
      subject : `Booking ${action} — ${booking.room_name} on ${booking.booking_date}`,
      body    : `Dear ${booking.requester_name},

Your booking request has been ${action} by Admin.

Room      : ${booking.room_name}, ${booking.location}
Date      : ${booking.booking_date}
Time Slot : ${booking.time_slot} (${booking.start_time} - ${booking.end_time})
Purpose   : ${booking.purpose}
Decision  : ${action}`,
    };

    try {
      // plug in real mailer here: await mailerService.send(payload);
      await this.logNotification(booking_id, `BookingDecision_${action}`, booking.requester_email, "Sent");
      return { success: true, message: `${booking.requester_name} notified of booking ${action}.`, payload };

    } catch (err) {
      await this.logNotification(booking_id, `BookingDecision_${action}`, booking.requester_email, "Failed", err.message);
      return { success: false, message: "Notification delivery failed. Failure has been logged." };
    }
  }

  // 7. Retry all failed notifications (Alternate Course S4)
  async retryFailedNotifications() {
    const failed = await this.getFailedNotifications();

    if (!failed.length) {
      return { success: true, message: "No failed notifications to retry." };
    }

    const retryResults = [];

    for (const log of failed) {
      try {
        // plug in real mailer here: await mailerService.resend(log);
        const [result] = await sequelize.query(
          `UPDATE NotificationLogs
           SET status = 'Sent', error_message = NULL, sent_at = GETDATE()
           WHERE log_id = ?`,
          { replacements: [log.log_id] }
        );
        retryResults.push({ log_id: log.log_id, status: "Retried and Sent" });

      } catch (err) {
        const [result] = await sequelize.query(
          `UPDATE NotificationLogs
           SET error_message = ?, sent_at = GETDATE()
           WHERE log_id = ?`,
          { replacements: [err.message, log.log_id] }
        );
        retryResults.push({ log_id: log.log_id, status: "Retry Failed", error: err.message });
      }
    }

    return { success: true, retryResults };
  }

}

module.exports = new NotificationService();