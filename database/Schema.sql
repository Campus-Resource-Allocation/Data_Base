-- ============================================================
-- 1. DEPARTMENTS (unchanged)
-- ============================================================
CREATE TABLE Departments
(
    department_id INT IDENTITY(1,1) NOT NULL,
    name VARCHAR(100) NOT NULL,

    CONSTRAINT PK_Departments      PRIMARY KEY (department_id),
    CONSTRAINT UQ_Departments_Name UNIQUE      (name)
);


-- ============================================================
-- 2. TEACHERS (unchanged)
-- ============================================================
CREATE TABLE Teachers
(
    teacher_id INT IDENTITY(1,1) NOT NULL,
    name VARCHAR(100) NOT NULL,
    department_id INT NULL,
    email VARCHAR(100) NOT NULL,
    is_available BIT NOT NULL DEFAULT 1,

    CONSTRAINT PK_Teachers       PRIMARY KEY (teacher_id),
    CONSTRAINT UQ_Teachers_Email UNIQUE      (email),
    CONSTRAINT FK_Teachers_Dept  FOREIGN KEY (department_id)
                                 REFERENCES  Departments(department_id)
                                 ON UPDATE CASCADE ON DELETE SET NULL
);


-- ============================================================
-- 3. STUDENTS (unchanged)
-- ============================================================
CREATE TABLE Students
(
    student_id INT IDENTITY(1,1) NOT NULL,
    roll_number VARCHAR(20) NOT NULL,
    name VARCHAR(100) NOT NULL,
    batch_year SMALLINT NOT NULL,
    section CHAR(2) NOT NULL,
    department_id INT NOT NULL,
    enrollment_status VARCHAR(20) NOT NULL DEFAULT 'Active',
    email VARCHAR(100) NOT NULL,

    CONSTRAINT PK_Students PRIMARY KEY (student_id),
    CONSTRAINT UQ_Students_Roll UNIQUE (roll_number),
    CONSTRAINT UQ_Students_Email   UNIQUE      (email),
    CONSTRAINT CHK_Students_Status CHECK       (enrollment_status IN ('Active','Inactive','Graduated')),
    CONSTRAINT FK_Students_Dept    FOREIGN KEY (department_id)
                                   REFERENCES  Departments(department_id)
                                   ON UPDATE CASCADE ON DELETE NO ACTION
);


-- ============================================================
-- 4. ROOMS (unchanged)
-- ============================================================
CREATE TABLE Rooms
(
    room_id INT IDENTITY(1,1) NOT NULL,
    room_number VARCHAR(3) NOT NULL,
    building VARCHAR(100) NOT NULL,
    floor INT NOT NULL,
    capacity INT NOT NULL,
    room_type VARCHAR(20) NOT NULL,

    CONSTRAINT PK_Rooms        PRIMARY KEY (room_id),
    CONSTRAINT UQ_Rooms_Number UNIQUE      (room_number),
    CONSTRAINT CHK_Rooms_Cap   CHECK       (capacity > 0),
    CONSTRAINT CHK_Rooms_Type  CHECK       (room_type IN (
        'Seminar Hall','Class Room','Computer Lab',
        'Robotics Lab','Electrical lab','English Lab'))
);


-- ============================================================
-- 5. COURSES
-- CHANGED: removed FK to CreditHourRules (table is dropped)
-- ============================================================
CREATE TABLE Courses
(
    course_code VARCHAR(20) NOT NULL,
    name VARCHAR(100) NOT NULL,
    credit_hours INT NOT NULL,
    department_id INT NOT NULL,
    course_type VARCHAR(10) NOT NULL,
    semester INT NOT NULL,

    CONSTRAINT PK_Courses          PRIMARY KEY (course_code),
    CONSTRAINT CHK_Courses_Credits CHECK       (credit_hours > 0),
    CONSTRAINT CHK_Courses_Type    CHECK       (course_type IN ('Theory','Lab')),
    CONSTRAINT CHK_Courses_Sem     CHECK       (semester BETWEEN 1 AND 8),
    CONSTRAINT FK_Courses_Dept     FOREIGN KEY (department_id)
                                   REFERENCES  Departments(department_id)
                                   ON UPDATE CASCADE ON DELETE CASCADE
);


-- ============================================================
-- 6. TIMESLOTS (unchanged structure, but now populated by LLM import)
-- ============================================================


CREATE TABLE TimeSlots
(
    slot_id INT IDENTITY(1,1) NOT NULL,
    department_id INT NOT NULL,
    semester INT NOT NULL,
    course_code VARCHAR(20) NOT NULL,
    day VARCHAR(10) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,

    CONSTRAINT PK_TimeSlots      PRIMARY KEY (slot_id),
    CONSTRAINT UQ_TimeSlots      UNIQUE      (department_id, semester, course_code, day, start_time),
    CONSTRAINT CHK_TS_Day        CHECK       (day IN ('Monday','Tuesday','Wednesday','Thursday','Friday')),
    CONSTRAINT CHK_TS_Times      CHECK       (end_time > start_time),
    CONSTRAINT CHK_TS_Semester   CHECK       (semester BETWEEN 1 AND 8),
    CONSTRAINT FK_TS_Dept        FOREIGN KEY (department_id) REFERENCES Departments(department_id) ON DELETE NO ACTION,
    CONSTRAINT FK_TS_Course      FOREIGN KEY (course_code)   REFERENCES Courses(course_code)       ON DELETE NO ACTION
);




-- ============================================================
-- 8. SCHEDULES (unchanged)
-- ============================================================
CREATE TABLE Schedules
(
    schedule_id INT IDENTITY(1,1) NOT NULL,
    course_code VARCHAR(20) NOT NULL,
    room_id INT NOT NULL,
    teacher_id INT NOT NULL,
    slot_id INT NOT NULL,
    section CHAR(2) NOT NULL,
    batch_year SMALLINT NOT NULL,
    department_id INT NOT NULL,

    CONSTRAINT PK_Schedules                 PRIMARY KEY (schedule_id),
    CONSTRAINT FK_Schedules_Course          FOREIGN KEY (course_code)   REFERENCES Courses(course_code)     ON DELETE CASCADE  ON UPDATE CASCADE,
    CONSTRAINT FK_Schedules_Room            FOREIGN KEY (room_id)       REFERENCES Rooms(room_id)           ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT FK_Schedules_Teacher         FOREIGN KEY (teacher_id)    REFERENCES Teachers(teacher_id)     ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT FK_Schedules_Slot            FOREIGN KEY (slot_id)       REFERENCES TimeSlots(slot_id)       ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT FK_Schedules_Dept            FOREIGN KEY (department_id) REFERENCES Departments(department_id) ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT UQ_Schedules_NoRoomClash     UNIQUE (room_id,    slot_id),
    CONSTRAINT UQ_Schedules_NoTeacherClash  UNIQUE (teacher_id, slot_id),
    CONSTRAINT UQ_Schedules_NoStudentConflict UNIQUE (course_code, section, batch_year, slot_id)
);


-- ============================================================
-- 9. BOOKINGS (unchanged)
-- ============================================================
CREATE TABLE Bookings
(
    booking_id INT IDENTITY(1,1) NOT NULL,
    room_id INT NOT NULL,
    teacher_id INT NULL,
    slot_id INT NOT NULL,
    booking_date DATE NOT NULL,
    purpose VARCHAR(30) NOT NULL,
    booked_by INT NOT NULL,
    status VARCHAR(10) NOT NULL DEFAULT 'Pending',

    CONSTRAINT PK_Bookings             PRIMARY KEY (booking_id),
    CONSTRAINT FK_Bookings_Room        FOREIGN KEY (room_id)    REFERENCES Rooms(room_id)       ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT FK_Bookings_Teacher     FOREIGN KEY (teacher_id) REFERENCES Teachers(teacher_id) ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT FK_Bookings_Slot        FOREIGN KEY (slot_id)    REFERENCES TimeSlots(slot_id)   ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT FK_Bookings_BookedBy    FOREIGN KEY (booked_by)  REFERENCES Teachers(teacher_id) ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT UQ_Bookings_NoDouble    UNIQUE      (room_id, slot_id, booking_date),
    CONSTRAINT CHK_Bookings_Purpose    CHECK       (purpose IN ('Makeup Class','Assignment Evaluation','Lab Session','Quiz/Test')),
    CONSTRAINT CHK_Bookings_Status     CHECK       (status  IN ('Pending','Confirmed','Cancelled'))
);


-- ============================================================
-- 10. USERS (unchanged)
-- ============================================================
CREATE TABLE Users
(
    user_id INT IDENTITY(1,1) NOT NULL,
    email VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(10) NOT NULL,
    reference_id INT NOT NULL,

    CONSTRAINT PK_Users       PRIMARY KEY (user_id),
    CONSTRAINT UQ_Users_Email UNIQUE      (email),
    CONSTRAINT CHK_Users_Role CHECK       (role IN ('Admin','Teacher','Student','TA'))
);


-- ============================================================
-- 11. LOGIN SESSIONS (unchanged)
-- ============================================================
CREATE TABLE LoginSessions
(
    session_id INT IDENTITY(1,1) NOT NULL,
    user_id INT NOT NULL,
    token VARCHAR(255) NOT NULL,
    login_time DATETIME NOT NULL DEFAULT GETDATE(),
    expires_at DATETIME NOT NULL,
    is_active BIT NOT NULL DEFAULT 1,

    CONSTRAINT PK_LoginSessions      PRIMARY KEY (session_id),
    CONSTRAINT UQ_LoginSessions_Token UNIQUE     (token),
    CONSTRAINT FK_LoginSessions_User FOREIGN KEY (user_id)
                                     REFERENCES  Users(user_id)
                                     ON DELETE CASCADE ON UPDATE CASCADE
);


-- ============================================================
-- 12. TAs (unchanged)
-- ============================================================
CREATE TABLE TAs (
    ta_id         INT          IDENTITY(1,1) NOT NULL,
    roll_number   VARCHAR(20)                NOT NULL,
    name          VARCHAR(100)               NOT NULL,
    email         VARCHAR(100)               NOT NULL,
    department_id INT                        NOT NULL,

    CONSTRAINT PK_TAs         PRIMARY KEY (ta_id),
    CONSTRAINT UQ_TAs_Email   UNIQUE      (email),
    CONSTRAINT UQ_TAs_Roll    UNIQUE      (roll_number),
    CONSTRAINT FK_TAs_Student FOREIGN KEY (roll_number)   REFERENCES Students(roll_number) ON UPDATE NO ACTION ON DELETE NO ACTION,
    CONSTRAINT FK_TAs_Dept    FOREIGN KEY (department_id) REFERENCES Departments(department_id) ON UPDATE NO ACTION ON DELETE NO ACTION
);
GO
CREATE TRIGGER TR_Users_ValidateReferenceId
ON Users
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (
        SELECT 1
    FROM inserted i
    WHERE
            -- Admin & Teacher → must exist in Teachers
            (i.role IN ('Admin','Teacher') AND NOT EXISTS (
                SELECT 1
        FROM Teachers
        WHERE teacher_id = i.reference_id))
        OR
        -- Student → must exist in Students (reference_id = roll_number won't work as INT)
        -- So Students table uses a surrogate: we match on student's auto-ID
        -- See note below
        (i.role = 'Student' AND NOT EXISTS (
                SELECT 1
        FROM Students
        WHERE student_id = i.reference_id))
        OR
        -- TA → must exist in TAs
        (i.role = 'TA' AND NOT EXISTS (
                SELECT 1
        FROM TAs
        WHERE ta_id = i.reference_id))
    )
    BEGIN
        RAISERROR('reference_id does not match any record in the role table.', 16, 1);
        ROLLBACK TRANSACTION;
    END
END;
GO
-- TR_Students_AutoAssignSection trigger stays exactly the same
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
    DECLARE @letter     INT = 65;
    -- ASCII for 'A'
    DECLARE @section    CHAR(2);
    DECLARE @count      INT;
    DECLARE @max        INT = 20;
    DECLARE @found      BIT = 0;

    WHILE @letter <= 90 -- ASCII for 'Z'
    BEGIN
        SET @section = CAST(@batch_year % 100 AS VARCHAR) + CHAR(@letter);
        -- e.g. 24A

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
    INSERT INTO Students
        (roll_number, name, batch_year, section, department_id, enrollment_status, email)
    VALUES
        (@roll_number, @name, @batch_year, @section, @department_id, @enrollment_status, @email);
END;