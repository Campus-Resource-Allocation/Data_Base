-- ============================================================
-- 1. DEPARTMENTS
-- ============================================================
CREATE TABLE Departments (
    department_id   INT          IDENTITY(1,1)   NOT NULL,
    name            VARCHAR(100)                 NOT NULL,

    CONSTRAINT PK_Departments       PRIMARY KEY (department_id),
    CONSTRAINT UQ_Departments_Name  UNIQUE      (name)
);


-- ============================================================
-- 2. TEACHERS
-- ============================================================
CREATE TABLE Teachers (
    teacher_id      INT           IDENTITY(1,1)   NOT NULL,
    name            VARCHAR(100)                  NOT NULL,
    department_id   INT                           NULL,
    email           VARCHAR(100)                  NOT NULL,
    is_available    BIT                           NOT NULL  DEFAULT 1,

    CONSTRAINT PK_Teachers          PRIMARY KEY (teacher_id),
    CONSTRAINT UQ_Teachers_Email    UNIQUE      (email),
    CONSTRAINT FK_Teachers_Dept     FOREIGN KEY (department_id)
                                    REFERENCES  Departments(department_id)
                                    ON UPDATE CASCADE
                                    ON DELETE SET NULL
);


-- ============================================================
-- 3. STUDENTS
-- ============================================================
CREATE TABLE Students (
    roll_number        VARCHAR(20)                   NOT NULL,
    name               VARCHAR(100)                  NOT NULL,
    batch_year         SMALLINT                      NOT NULL,
    section            CHAR(2)                       NOT NULL,
    department_id      INT                           NOT NULL,
    enrollment_status  VARCHAR(20)                   NOT NULL  DEFAULT 'Active',
    email              VARCHAR(100)                  NOT NULL,

    CONSTRAINT PK_Students          PRIMARY KEY (roll_number),
    CONSTRAINT UQ_Students_Email    UNIQUE      (email),
    CONSTRAINT CHK_Students_Status  CHECK       (enrollment_status IN ('Active','Inactive','Graduated')),
    CONSTRAINT FK_Students_Dept     FOREIGN KEY (department_id)
                                    REFERENCES  Departments(department_id)
                                    ON UPDATE CASCADE
                                    ON DELETE NO ACTION
);


-- ============================================================
-- 4. ROOMS
-- ============================================================
CREATE TABLE Rooms (
    room_id      INT          IDENTITY(1,1)   NOT NULL,
    room_number  VARCHAR(3)                   NOT NULL,
    building     VARCHAR(100)                 NOT NULL,
    floor        INT                          NOT NULL,
    capacity     INT                          NOT NULL,
    room_type    VARCHAR(20)                  NOT NULL,

    CONSTRAINT PK_Rooms           PRIMARY KEY (room_id),
    CONSTRAINT UQ_Rooms_Number    UNIQUE      (room_number),
    CONSTRAINT CHK_Rooms_Capacity CHECK       (capacity > 0),
    CONSTRAINT CHK_Rooms_Type     CHECK       (room_type IN ('Seminar Hall','Class Room','Computer Lab','Robotics Lab','Electrical lab','English Lab'))
);


-- ============================================================
-- 5. CREDIT HOUR RULES  (NEW)
-- Maps credit hours to class duration in minutes
-- ============================================================
CREATE TABLE CreditHourRules (
    credit_hours     INT            NOT NULL,  -- 1, 2, 3
    duration_minutes INT            NOT NULL,  -- actual class length in minutes

    CONSTRAINT PK_CreditHourRules PRIMARY KEY (credit_hours),
    CONSTRAINT CHK_CHR_Credits    CHECK (credit_hours > 0),
    CONSTRAINT CHK_CHR_Duration   CHECK (duration_minutes > 0)
);

-- Seed the rules as per your requirements
INSERT INTO CreditHourRules (credit_hours, duration_minutes) VALUES
(3, 90),   -- 3 credit hours = 1.5 hours = 90 minutes
(2, 120),  -- 2 credit hours = 2.0 hours = 120 minutes
(1, 180);  -- 1 credit hour  = 3.0 hours = 180 minutes


-- ============================================================
-- 6. COURSES  (updated — now references CreditHourRules)
-- ============================================================
CREATE TABLE Courses (
    course_code   VARCHAR(20)   NOT NULL,
    name          VARCHAR(100)  NOT NULL,
    credit_hours  INT           NOT NULL,
    department_id INT           NOT NULL,
    course_type   VARCHAR(10)   NOT NULL,
    semester      INT           NOT NULL,

    CONSTRAINT PK_Courses           PRIMARY KEY (course_code),
    CONSTRAINT CHK_Courses_Credits  CHECK       (credit_hours > 0),
    CONSTRAINT CHK_Courses_Type     CHECK       (course_type IN ('Theory','Lab')),
    CONSTRAINT CHK_Courses_Semester CHECK       (semester BETWEEN 1 AND 8),
    CONSTRAINT FK_Courses_Dept      FOREIGN KEY (department_id)
                                    REFERENCES  Departments(department_id)
                                    ON UPDATE CASCADE
                                    ON DELETE CASCADE,
    -- enforce that credit_hours must exist in CreditHourRules
    CONSTRAINT FK_Courses_CHR       FOREIGN KEY (credit_hours)
                                    REFERENCES  CreditHourRules(credit_hours)
);


-- ============================================================
-- 7. TIMESLOTS
-- ============================================================
CREATE TABLE TimeSlots (
    slot_id     INT         IDENTITY(1,1)   NOT NULL,
    day         VARCHAR(10)                 NOT NULL,
    start_time  TIME                        NOT NULL,
    end_time    TIME                        NOT NULL,

    CONSTRAINT PK_TimeSlots        PRIMARY KEY (slot_id),
    CONSTRAINT UQ_TimeSlots_Unique UNIQUE      (day, start_time, end_time),
    CONSTRAINT CHK_TimeSlots_Day   CHECK       (day IN ('Monday','Tuesday','Wednesday','Thursday','Friday')),
    CONSTRAINT CHK_TimeSlots_Times CHECK       (end_time > start_time)
);


-- ============================================================
-- 8. SCHEDULES
-- ============================================================
CREATE TABLE Schedules (
    schedule_id   INT          IDENTITY(1,1)   NOT NULL,
    course_code   VARCHAR(20)                  NOT NULL,
    room_id       INT                          NOT NULL,
    teacher_id    INT                          NOT NULL,
    slot_id       INT                          NOT NULL,
    section       CHAR(2)                      NOT NULL,
    batch_year    SMALLINT                     NOT NULL,
    department_id INT                          NOT NULL,

    CONSTRAINT PK_Schedules     PRIMARY KEY (schedule_id),

    CONSTRAINT FK_Schedules_Course   FOREIGN KEY (course_code)
                                     REFERENCES  Courses(course_code)
                                     ON DELETE CASCADE
                                     ON UPDATE CASCADE,

    CONSTRAINT FK_Schedules_Room     FOREIGN KEY (room_id)
                                     REFERENCES  Rooms(room_id)
                                     ON DELETE NO ACTION
                                     ON UPDATE NO ACTION,

    CONSTRAINT FK_Schedules_Teacher  FOREIGN KEY (teacher_id)
                                     REFERENCES  Teachers(teacher_id)
                                     ON DELETE NO ACTION
                                     ON UPDATE NO ACTION,

    CONSTRAINT FK_Schedules_Slot     FOREIGN KEY (slot_id)
                                     REFERENCES  TimeSlots(slot_id)
                                     ON DELETE NO ACTION
                                     ON UPDATE NO ACTION,

    CONSTRAINT FK_Schedules_Dept     FOREIGN KEY (department_id)
                                     REFERENCES  Departments(department_id)
                                     ON DELETE NO ACTION
                                     ON UPDATE NO ACTION,

    CONSTRAINT UQ_Schedules_NoRoomClash        UNIQUE (room_id,     slot_id),
    CONSTRAINT UQ_Schedules_NoTeacherClash     UNIQUE (teacher_id,  slot_id),
    CONSTRAINT UQ_Schedules_NoStudentConflict  UNIQUE (course_code, section, batch_year, slot_id)
);


-- ============================================================
-- 9. BOOKINGS
-- ============================================================
CREATE TABLE Bookings (
    booking_id    INT          IDENTITY(1,1)   NOT NULL,
    room_id       INT                          NOT NULL,
    teacher_id    INT                          NULL,
    slot_id       INT                          NOT NULL,
    booking_date  DATE                         NOT NULL,
    purpose       VARCHAR(30)                  NOT NULL,
    booked_by     INT                          NOT NULL,
    status        VARCHAR(10)                  NOT NULL  DEFAULT 'Pending',

    CONSTRAINT PK_Bookings      PRIMARY KEY (booking_id),

    CONSTRAINT FK_Bookings_Room     FOREIGN KEY (room_id)
                                    REFERENCES  Rooms(room_id)
                                    ON DELETE NO ACTION
                                    ON UPDATE NO ACTION,

    CONSTRAINT FK_Bookings_Teacher  FOREIGN KEY (teacher_id)
                                    REFERENCES  Teachers(teacher_id)
                                    ON DELETE NO ACTION
                                    ON UPDATE NO ACTION,

    CONSTRAINT FK_Bookings_Slot     FOREIGN KEY (slot_id)
                                    REFERENCES  TimeSlots(slot_id)
                                    ON DELETE NO ACTION
                                    ON UPDATE NO ACTION,

    CONSTRAINT FK_Bookings_BookedBy FOREIGN KEY (booked_by)
                                    REFERENCES  Teachers(teacher_id)
                                    ON DELETE NO ACTION
                                    ON UPDATE NO ACTION,

    CONSTRAINT UQ_Bookings_NoDoubleBook UNIQUE      (room_id, slot_id, booking_date),
    CONSTRAINT CHK_Bookings_Purpose     CHECK       (purpose IN ('Makeup Class','Assignment Evaluation','Lab Session','Quiz/Test')),
    CONSTRAINT CHK_Bookings_Status      CHECK       (status  IN ('Pending','Confirmed','Cancelled'))
);


-- ============================================================
-- 10. USERS
-- ============================================================
CREATE TABLE Users (
    user_id        INT           IDENTITY(1,1)   NOT NULL,
    email          VARCHAR(100)                  NOT NULL,
    password_hash  VARCHAR(255)                  NOT NULL,
    role           VARCHAR(10)                   NOT NULL,
    reference_id   INT                           NOT NULL,

    CONSTRAINT PK_Users       PRIMARY KEY (user_id),
    CONSTRAINT UQ_Users_Email UNIQUE      (email),
    CONSTRAINT CHK_Users_Role CHECK       (role IN ('Admin','Teacher','Student','TA'))
);


-- ============================================================
-- 11. LOGIN SESSIONS  (NEW)
-- Tracks active user sessions for UC-01 / UC-02
-- ============================================================
CREATE TABLE LoginSessions (
    session_id    INT            IDENTITY(1,1)   NOT NULL,
    user_id       INT                            NOT NULL,
    token         VARCHAR(255)                   NOT NULL,  -- JWT or session token
    login_time    DATETIME                       NOT NULL  DEFAULT GETDATE(),
    expires_at    DATETIME                       NOT NULL,  -- token expiry
    is_active     BIT                            NOT NULL  DEFAULT 1,  -- 0 = logged out

    CONSTRAINT PK_LoginSessions       PRIMARY KEY (session_id),
    CONSTRAINT UQ_LoginSessions_Token UNIQUE      (token),
    CONSTRAINT FK_LoginSessions_User  FOREIGN KEY (user_id)
                                      REFERENCES  Users(user_id)
                                      ON DELETE CASCADE
                                      ON UPDATE CASCADE
);


-- ============================================================
-- STORED PROCEDURE: Generate_Timetable  (NEW)
-- Auto-generates time slots based on university hours
-- and credit hour rules, then fills the Schedules table
-- ============================================================
GO
CREATE PROCEDURE Generate_Timetable
    @university_start_time  TIME,   -- e.g. '08:00'
    @university_end_time    TIME    -- e.g. '16:00'
AS
BEGIN
    SET NOCOUNT ON;

    -- Step 1: Clear old generated slots (keep manually added ones if needed)
    DELETE FROM TimeSlots;

    -- Step 2: Generate time slots for each day based on CreditHourRules
    -- We generate slots for all 3 duration types across all 5 days
    DECLARE @days TABLE (day_name VARCHAR(10));
    INSERT INTO @days VALUES ('Monday'),('Tuesday'),('Wednesday'),('Thursday'),('Friday');

    DECLARE @day         VARCHAR(10);
    DECLARE @start       TIME;
    DECLARE @end         TIME;
    DECLARE @duration    INT;

    -- Loop over each day
    DECLARE day_cursor CURSOR FOR SELECT day_name FROM @days;
    OPEN day_cursor;
    FETCH NEXT FROM day_cursor INTO @day;

    WHILE @@FETCH_STATUS = 0
    BEGIN
        -- Loop over each credit hour rule (1, 2, 3 credit hours)
        DECLARE @credit INT;
        DECLARE rule_cursor CURSOR FOR
            SELECT credit_hours, duration_minutes FROM CreditHourRules ORDER BY credit_hours DESC;
        OPEN rule_cursor;
        FETCH NEXT FROM rule_cursor INTO @credit, @duration;

        WHILE @@FETCH_STATUS = 0
        BEGIN
            SET @start = @university_start_time;

            -- Keep slotting until we exceed university end time
            WHILE DATEADD(MINUTE, @duration, CAST(@start AS DATETIME)) <=
                  CAST(@university_end_time AS DATETIME)
            BEGIN
                SET @end = CAST(DATEADD(MINUTE, @duration,
                           CAST(@start AS DATETIME)) AS TIME);

                -- Insert slot only if it doesn't already exist
                IF NOT EXISTS (
                    SELECT 1 FROM TimeSlots
                    WHERE day = @day
                      AND start_time = @start
                      AND end_time   = @end
                )
                BEGIN
                    INSERT INTO TimeSlots (day, start_time, end_time)
                    VALUES (@day, @start, @end);
                END

                SET @start = @end; -- next slot starts where this one ended
            END

            FETCH NEXT FROM rule_cursor INTO @credit, @duration;
        END

        CLOSE rule_cursor;
        DEALLOCATE rule_cursor;

        FETCH NEXT FROM day_cursor INTO @day;
    END

    CLOSE day_cursor;
    DEALLOCATE day_cursor;

    PRINT 'Time slots generated successfully.';
END;
GO


-- ============================================================
-- TRIGGER: Auto-assign section on student enrollment  (NEW)
-- Max 20 students per section, overflow goes to next letter
-- Section format: BatchYear + Letter e.g. 24A, 24B
-- ============================================================
GO
CREATE TRIGGER TR_Students_AutoAssignSection
ON Students
INSTEAD OF INSERT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @roll_number       VARCHAR(20);
    DECLARE @name              VARCHAR(100);
    DECLARE @batch_year        SMALLINT;
    DECLARE @department_id     INT;
    DECLARE @enrollment_status VARCHAR(20);
    DECLARE @email             VARCHAR(100);

    -- Read from the inserted virtual table
    SELECT
        @roll_number       = roll_number,
        @name              = name,
        @batch_year        = batch_year,
        @department_id     = department_id,
        @enrollment_status = enrollment_status,
        @email             = email
    FROM inserted;

    -- Find the correct section using overflow logic
    DECLARE @letter     INT = 65; -- ASCII for 'A'
    DECLARE @section    CHAR(2);
    DECLARE @count      INT;
    DECLARE @max        INT = 20;
    DECLARE @found      BIT = 0;

    WHILE @letter <= 90 -- ASCII for 'Z'
    BEGIN
        SET @section = CAST(@batch_year % 100 AS VARCHAR) + CHAR(@letter); -- e.g. 24A

        SELECT @count = COUNT(*)
        FROM Students
        WHERE batch_year     = @batch_year
          AND section        = @section
          AND department_id  = @department_id
          AND enrollment_status = 'Active';

        IF @count < @max
        BEGIN
            SET @found = 1;
            BREAK;
        END

        SET @letter = @letter + 1;
    END

    IF @found = 0
    BEGIN
        RAISERROR('All sections are full for this batch and department.', 16, 1);
        RETURN;
    END

    -- Insert with auto-assigned section
    INSERT INTO Students (roll_number, name, batch_year, section, department_id, enrollment_status, email)
    VALUES (@roll_number, @name, @batch_year, @section, @department_id, @enrollment_status, @email);
END;
GO
-- ============================================================
-- TA TABLE 
-- ============================================================
CREATE TABLE TAs (
    ta_id           INT          IDENTITY(1,1)   NOT NULL,
    roll_number     VARCHAR(20)                  NOT NULL,
    name            VARCHAR(100)                 NOT NULL,
    email           VARCHAR(100)                 NOT NULL,
    department_id   INT                          NOT NULL,

    CONSTRAINT PK_TAs           PRIMARY KEY (ta_id),
    CONSTRAINT UQ_TAs_Email     UNIQUE      (email),
    CONSTRAINT UQ_TAs_Roll      UNIQUE      (roll_number),

    -- TA must be an existing student
    CONSTRAINT FK_TAs_Student   FOREIGN KEY (roll_number)
                                REFERENCES  Students(roll_number)
                                ON UPDATE CASCADE
                                ON DELETE NO ACTION,

    -- TA belongs to a department
    CONSTRAINT FK_TAs_Dept      FOREIGN KEY (department_id)
                                REFERENCES  Departments(department_id)
                                ON UPDATE CASCADE
                                ON DELETE NO ACTION
);