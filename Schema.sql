-- ============================================================
-- 1. DEPARTMENTS
-- ============================================================
CREATE TABLE Departments (
    department_id   INT          IDENTITY(1,1)   NOT NULL,--new id assign to the new department
    name            VARCHAR(100)                 NOT NULL,--like cs,ee,ds etc

    CONSTRAINT PK_Departments       PRIMARY KEY (department_id),
    CONSTRAINT UQ_Departments_Name  UNIQUE      (name)
);
 

-- ============================================================
-- 2. TEACHERS
-- ============================================================
CREATE TABLE Teachers (
    teacher_id      INT           IDENTITY(1,1)   NOT NULL,-- hr teacher ko ak new id assign ho jati hay
    name            VARCHAR(100)                  NOT NULL,-- name of the teacher
    department_id   INT                           NULL,-- kon sa teacher kis department may kam kr rha hay 
    email           VARCHAR(100)                  NOT NULL,-- email to give info about the current class 
    is_available    BIT                           NOT NULL  DEFAULT 1,--teacher valiable hay ya nai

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
    roll_number        VARCHAR(20)                   NOT NULL,   -- User enters manually e.g. 24L-0608
    name               VARCHAR(100)                  NOT NULL,
    batch_year         SMALLINT                      NOT NULL,--24,23 etc
    section            CHAR(2)                       NOT NULL,--3e etc
    department_id      INT                           NOT NULL,--kis department ka student hay
    enrollment_status  VARCHAR(20)                   NOT NULL  DEFAULT 'Active',--graduate ya semester freez to nai kra ya wa 
    email              VARCHAR(100)                  NOT NULL,

    CONSTRAINT PK_Students          PRIMARY KEY (roll_number),  -- roll_number is PK, must be unique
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
    room_id      INT          IDENTITY(1,1)   NOT NULL,-- hr room ko ak id assign ho jai gi
    room_number  VARCHAR(3)                   NOT NULL,-- also primary key but for the safer side hm isko use nai kr rhay 
    building     VARCHAR(100)                 NOT NULL,--kis building may class hay like new building electrical etc 
    floor        INT                          NOT NULL,--kon sa floor hay
    capacity     INT                          NOT NULL,--kitni capacity hay class ki
    room_type    VARCHAR(20)                  NOT NULL,-- lab hay ya class hay 

    CONSTRAINT PK_Rooms           PRIMARY KEY (room_id),
    CONSTRAINT UQ_Rooms_Number    UNIQUE      (room_number),
    CONSTRAINT CHK_Rooms_Capacity CHECK       (capacity > 0),
    CONSTRAINT CHK_Rooms_Type     CHECK       (room_type IN ('Seminar Hall','Class Room','Computer Lab','Robotics Lab','Electrical lab','English Lab'))
);
 

-- ============================================================
-- 5. COURSES
-- ============================================================
CREATE TABLE Courses (
    course_code   VARCHAR(20)   NOT NULL,--course code like CS2001
    name          VARCHAR(100)  NOT NULL,--name of the course like DataBase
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
                                    ON DELETE CASCADE
);
 

-- ============================================================
-- 6. TIMESLOTS
-- ============================================================
CREATE TABLE TimeSlots (
    slot_id     INT         IDENTITY(1,1)   NOT NULL,--hr ko ak new id assign ho jai gi 
    day         VARCHAR(10)                 NOT NULL,--kis din hay 
    start_time  TIME                        NOT NULL,
    end_time    TIME                        NOT NULL,

    CONSTRAINT PK_TimeSlots        PRIMARY KEY (slot_id),
    CONSTRAINT UQ_TimeSlots_Unique UNIQUE      (day, start_time, end_time),
    CONSTRAINT CHK_TimeSlots_Day   CHECK       (day IN ('Monday','Tuesday','Wednesday','Thursday','Friday')),
    CONSTRAINT CHK_TimeSlots_Times CHECK       (end_time > start_time)
);
 

-- ============================================================
-- 7. SCHEDULES   (Core table — drives all 3 features)
-- ============================================================
CREATE TABLE Schedules (
    schedule_id   INT          IDENTITY(1,1)   NOT NULL,--simple primary key
    course_code   VARCHAR(20)                  NOT NULL,
    room_id       INT                          NOT NULL,
    teacher_id    INT                          NOT NULL,
    slot_id       INT                          NOT NULL,
    section       CHAR(2)                      NOT NULL,
    batch_year    SMALLINT                     NOT NULL,
    department_id INT                          NOT NULL,

    CONSTRAINT PK_Schedules     PRIMARY KEY (schedule_id),

    -- Referential Integrity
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

    -- Conflict Prevention
    CONSTRAINT UQ_Schedules_NoRoomClash        UNIQUE (room_id,     slot_id),
    CONSTRAINT UQ_Schedules_NoTeacherClash     UNIQUE (teacher_id,  slot_id),
    CONSTRAINT UQ_Schedules_NoStudentConflict  UNIQUE (course_code, section, batch_year, slot_id)
);
 

-- ============================================================
-- 8. BOOKINGS   (Makeup classes, quizzes, evaluations)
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

    -- Referential Integrity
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

    -- No double booking of the same room on same date and time slot
    CONSTRAINT UQ_Bookings_NoDoubleBook UNIQUE      (room_id, slot_id, booking_date),
    CONSTRAINT CHK_Bookings_Purpose     CHECK       (purpose IN ('Makeup Class','Assignment Evaluation','Lab Session','Quiz/Test')),
    CONSTRAINT CHK_Bookings_Status      CHECK       (status  IN ('Pending','Confirmed','Cancelled'))
);
 

-- ============================================================
-- 9. USERS   (Authentication & Role-Based Access Control)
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