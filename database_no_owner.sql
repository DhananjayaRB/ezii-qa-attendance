--
-- PostgreSQL database dump
--

-- Dumped from database version 16.9 (84ade85)
-- Dumped by pg_dump version 16.9

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

ALTER TABLE IF EXISTS ONLY public.working_methods DROP CONSTRAINT IF EXISTS working_methods_organization_id_organizations_id_fk;
ALTER TABLE IF EXISTS ONLY public.shifts DROP CONSTRAINT IF EXISTS shifts_organization_id_organizations_id_fk;
ALTER TABLE IF EXISTS ONLY public.recording_modes DROP CONSTRAINT IF EXISTS recording_modes_updated_by_users_id_fk;
ALTER TABLE IF EXISTS ONLY public.recording_modes DROP CONSTRAINT IF EXISTS recording_modes_created_by_users_id_fk;
ALTER TABLE IF EXISTS ONLY public.leave_requests DROP CONSTRAINT IF EXISTS leave_requests_user_id_users_id_fk;
ALTER TABLE IF EXISTS ONLY public.leave_requests DROP CONSTRAINT IF EXISTS leave_requests_approved_by_users_id_fk;
ALTER TABLE IF EXISTS ONLY public.geofence_locations DROP CONSTRAINT IF EXISTS geofence_locations_organization_id_organizations_id_fk;
ALTER TABLE IF EXISTS ONLY public.employee_shifts DROP CONSTRAINT IF EXISTS employee_shifts_user_id_users_id_fk;
ALTER TABLE IF EXISTS ONLY public.employee_shifts DROP CONSTRAINT IF EXISTS employee_shifts_shift_id_shifts_id_fk;
ALTER TABLE IF EXISTS ONLY public.departments DROP CONSTRAINT IF EXISTS departments_organization_id_organizations_id_fk;
ALTER TABLE IF EXISTS ONLY public.departments DROP CONSTRAINT IF EXISTS departments_manager_id_users_id_fk;
ALTER TABLE IF EXISTS ONLY public.communication_channels DROP CONSTRAINT IF EXISTS communication_channels_organization_id_organizations_id_fk;
ALTER TABLE IF EXISTS ONLY public.business_hours DROP CONSTRAINT IF EXISTS business_hours_organization_id_organizations_id_fk;
ALTER TABLE IF EXISTS ONLY public.break_management DROP CONSTRAINT IF EXISTS break_management_organization_id_organizations_id_fk;
ALTER TABLE IF EXISTS ONLY public.attendance_records DROP CONSTRAINT IF EXISTS attendance_records_user_id_users_id_fk;
ALTER TABLE IF EXISTS ONLY public.attendance_records DROP CONSTRAINT IF EXISTS attendance_records_organization_id_organizations_id_fk;
ALTER TABLE IF EXISTS ONLY public.attendance_process_scheduler DROP CONSTRAINT IF EXISTS attendance_process_scheduler_updated_by_fkey;
ALTER TABLE IF EXISTS ONLY public.attendance_process_scheduler DROP CONSTRAINT IF EXISTS attendance_process_scheduler_organization_id_organizations_id_f;
ALTER TABLE IF EXISTS ONLY public.attendance_process_scheduler DROP CONSTRAINT IF EXISTS attendance_process_scheduler_created_by_fkey;
ALTER TABLE IF EXISTS ONLY public.attendance_frameworks DROP CONSTRAINT IF EXISTS attendance_frameworks_shift_id_shifts_id_fk;
ALTER TABLE IF EXISTS ONLY public.attendance_frameworks DROP CONSTRAINT IF EXISTS attendance_frameworks_reporting_manager_id_users_id_fk;
ALTER TABLE IF EXISTS ONLY public.attendance_frameworks DROP CONSTRAINT IF EXISTS attendance_frameworks_organization_id_organizations_id_fk;
ALTER TABLE IF EXISTS ONLY public.attendance_frameworks DROP CONSTRAINT IF EXISTS attendance_frameworks_communication_channel_id_communication_ch;
ALTER TABLE IF EXISTS ONLY public.attendance_frameworks DROP CONSTRAINT IF EXISTS attendance_frameworks_business_hours_id_business_hours_id_fk;
ALTER TABLE IF EXISTS ONLY public.attendance_frameworks DROP CONSTRAINT IF EXISTS attendance_frameworks_break_management_id_break_management_id_f;
ALTER TABLE IF EXISTS ONLY public.attendance_frameworks DROP CONSTRAINT IF EXISTS attendance_frameworks_attendance_process_scheduler_id_attendanc;
ALTER TABLE IF EXISTS ONLY public.attendance_cutoff DROP CONSTRAINT IF EXISTS attendance_cutoff_organization_id_organizations_id_fk;
ALTER TABLE IF EXISTS ONLY public.attendance_config DROP CONSTRAINT IF EXISTS attendance_config_organization_id_organizations_id_fk;
DROP INDEX IF EXISTS public.unique_rule_name_per_org;
DROP INDEX IF EXISTS public.unique_recording_mode_per_org_active;
DROP INDEX IF EXISTS public.idx_recording_modes_org_active;
DROP INDEX IF EXISTS public.idx_recording_modes_category;
DROP INDEX IF EXISTS public.attendance_notifications_org_active_idx;
DROP INDEX IF EXISTS public."IDX_session_expire";
ALTER TABLE IF EXISTS ONLY public.working_methods DROP CONSTRAINT IF EXISTS working_methods_pkey;
ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS users_pkey;
ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS users_employee_id_unique;
ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS users_email_unique;
ALTER TABLE IF EXISTS ONLY public.shifts DROP CONSTRAINT IF EXISTS shifts_pkey;
ALTER TABLE IF EXISTS ONLY public.sessions DROP CONSTRAINT IF EXISTS sessions_pkey;
ALTER TABLE IF EXISTS ONLY public.roles DROP CONSTRAINT IF EXISTS roles_pkey;
ALTER TABLE IF EXISTS ONLY public.recording_modes DROP CONSTRAINT IF EXISTS recording_modes_pkey;
ALTER TABLE IF EXISTS ONLY public.organizations DROP CONSTRAINT IF EXISTS organizations_pkey;
ALTER TABLE IF EXISTS ONLY public.leave_requests DROP CONSTRAINT IF EXISTS leave_requests_pkey;
ALTER TABLE IF EXISTS ONLY public.geofence_locations DROP CONSTRAINT IF EXISTS geofence_locations_pkey;
ALTER TABLE IF EXISTS ONLY public.employee_shifts DROP CONSTRAINT IF EXISTS employee_shifts_pkey;
ALTER TABLE IF EXISTS ONLY public.departments DROP CONSTRAINT IF EXISTS departments_pkey;
ALTER TABLE IF EXISTS ONLY public.communication_channels DROP CONSTRAINT IF EXISTS communication_channels_pkey;
ALTER TABLE IF EXISTS ONLY public.business_hours DROP CONSTRAINT IF EXISTS business_hours_pkey;
ALTER TABLE IF EXISTS ONLY public.break_management DROP CONSTRAINT IF EXISTS break_management_pkey;
ALTER TABLE IF EXISTS ONLY public.attendance_records DROP CONSTRAINT IF EXISTS attendance_records_pkey;
ALTER TABLE IF EXISTS ONLY public.attendance_process_scheduler DROP CONSTRAINT IF EXISTS attendance_process_scheduler_pkey;
ALTER TABLE IF EXISTS ONLY public.attendance_notifications DROP CONSTRAINT IF EXISTS attendance_notifications_pkey;
ALTER TABLE IF EXISTS ONLY public.attendance_frameworks DROP CONSTRAINT IF EXISTS attendance_frameworks_pkey;
ALTER TABLE IF EXISTS ONLY public.attendance_cutoff DROP CONSTRAINT IF EXISTS attendance_cutoff_pkey;
ALTER TABLE IF EXISTS ONLY public.attendance_config DROP CONSTRAINT IF EXISTS attendance_config_pkey;
ALTER TABLE IF EXISTS public.working_methods ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.shifts ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.roles ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.recording_modes ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.organizations ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.leave_requests ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.geofence_locations ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.employee_shifts ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.departments ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.communication_channels ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.business_hours ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.break_management ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.attendance_records ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.attendance_process_scheduler ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.attendance_notifications ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.attendance_frameworks ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.attendance_cutoff ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.attendance_config ALTER COLUMN id DROP DEFAULT;
DROP SEQUENCE IF EXISTS public.working_methods_id_seq;
DROP TABLE IF EXISTS public.working_methods;
DROP TABLE IF EXISTS public.users;
DROP SEQUENCE IF EXISTS public.shifts_id_seq;
DROP TABLE IF EXISTS public.shifts;
DROP TABLE IF EXISTS public.sessions;
DROP SEQUENCE IF EXISTS public.roles_id_seq;
DROP TABLE IF EXISTS public.roles;
DROP SEQUENCE IF EXISTS public.recording_modes_id_seq;
DROP TABLE IF EXISTS public.recording_modes;
DROP SEQUENCE IF EXISTS public.organizations_id_seq;
DROP TABLE IF EXISTS public.organizations;
DROP SEQUENCE IF EXISTS public.leave_requests_id_seq;
DROP TABLE IF EXISTS public.leave_requests;
DROP SEQUENCE IF EXISTS public.geofence_locations_id_seq;
DROP TABLE IF EXISTS public.geofence_locations;
DROP SEQUENCE IF EXISTS public.employee_shifts_id_seq;
DROP TABLE IF EXISTS public.employee_shifts;
DROP SEQUENCE IF EXISTS public.departments_id_seq;
DROP TABLE IF EXISTS public.departments;
DROP SEQUENCE IF EXISTS public.communication_channels_id_seq;
DROP TABLE IF EXISTS public.communication_channels;
DROP SEQUENCE IF EXISTS public.business_hours_id_seq;
DROP TABLE IF EXISTS public.business_hours;
DROP SEQUENCE IF EXISTS public.break_management_id_seq;
DROP TABLE IF EXISTS public.break_management;
DROP SEQUENCE IF EXISTS public.attendance_records_id_seq;
DROP TABLE IF EXISTS public.attendance_records;
DROP SEQUENCE IF EXISTS public.attendance_process_scheduler_id_seq;
DROP TABLE IF EXISTS public.attendance_process_scheduler;
DROP SEQUENCE IF EXISTS public.attendance_notifications_id_seq;
DROP TABLE IF EXISTS public.attendance_notifications;
DROP SEQUENCE IF EXISTS public.attendance_frameworks_id_seq;
DROP TABLE IF EXISTS public.attendance_frameworks;
DROP SEQUENCE IF EXISTS public.attendance_cutoff_id_seq;
DROP TABLE IF EXISTS public.attendance_cutoff;
DROP SEQUENCE IF EXISTS public.attendance_config_id_seq;
DROP TABLE IF EXISTS public.attendance_config;
SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: attendance_config; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.attendance_config (
    id integer NOT NULL,
    organization_id integer,
    config_type character varying NOT NULL,
    config_data jsonb NOT NULL,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: attendance_config_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.attendance_config_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: attendance_config_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.attendance_config_id_seq OWNED BY public.attendance_config.id;


--
-- Name: attendance_cutoff; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.attendance_cutoff (
    id integer NOT NULL,
    organization_id integer NOT NULL,
    pay_period character varying NOT NULL,
    month integer NOT NULL,
    year integer NOT NULL,
    cutoff_date date NOT NULL,
    grace_days integer DEFAULT 0,
    deadline_for_registration date,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: attendance_cutoff_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.attendance_cutoff_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: attendance_cutoff_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.attendance_cutoff_id_seq OWNED BY public.attendance_cutoff.id;


--
-- Name: attendance_frameworks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.attendance_frameworks (
    id integer NOT NULL,
    organization_id integer NOT NULL,
    name character varying(255) NOT NULL,
    description text,
    effective_date date,
    end_date date,
    shift_id integer,
    shift_name character varying,
    work_pattern character varying,
    business_hours_id integer,
    break_management_id integer,
    working_method_ids jsonb DEFAULT '[]'::jsonb,
    punctuality_rules jsonb,
    recording_mode_ids jsonb DEFAULT '[]'::jsonb,
    communication_channel_id integer,
    attendance_process_scheduler_id integer,
    assigned_employee_ids jsonb DEFAULT '[]'::jsonb,
    reporting_manager_id character varying,
    status character varying DEFAULT 'draft'::character varying,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: attendance_frameworks_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.attendance_frameworks_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: attendance_frameworks_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.attendance_frameworks_id_seq OWNED BY public.attendance_frameworks.id;


--
-- Name: attendance_notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.attendance_notifications (
    id integer NOT NULL,
    organization_id integer NOT NULL,
    rule_name character varying(30) NOT NULL,
    condition_type character varying(100) NOT NULL,
    condition_value integer NOT NULL,
    condition_unit character varying(20) NOT NULL,
    number_of_instances character varying(20) NOT NULL,
    period character varying(50),
    calendar_months text[] NOT NULL,
    outcome_type character varying(20) NOT NULL,
    select_outcome character varying(100) NOT NULL,
    message text NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_by integer,
    updated_by integer,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    condition_operator character varying(10) DEFAULT '='::character varying,
    reset_behavior character varying(20),
    lop_days numeric(5,2),
    bonus_amount numeric(10,2),
    comp_off_days numeric(5,2),
    deduct_leave_days numeric(5,2),
    leave_type character varying(50),
    condition_operator2 character varying(10),
    condition_value2 integer,
    CONSTRAINT attendance_notifications_outcome_type_check CHECK (((outcome_type)::text = ANY ((ARRAY['reward'::character varying, 'penalty'::character varying])::text[])))
);


--
-- Name: attendance_notifications_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.attendance_notifications_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: attendance_notifications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.attendance_notifications_id_seq OWNED BY public.attendance_notifications.id;


--
-- Name: attendance_process_scheduler; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.attendance_process_scheduler (
    id integer NOT NULL,
    organization_id integer,
    name character varying(255) NOT NULL,
    type character varying(100) NOT NULL,
    frequency integer NOT NULL,
    slots jsonb,
    optional_checkbox boolean DEFAULT false,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    day_of_week text[],
    created_by character varying,
    updated_by character varying
);


--
-- Name: attendance_process_scheduler_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.attendance_process_scheduler_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: attendance_process_scheduler_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.attendance_process_scheduler_id_seq OWNED BY public.attendance_process_scheduler.id;


--
-- Name: attendance_records; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.attendance_records (
    id integer NOT NULL,
    user_id character varying,
    organization_id integer,
    date date NOT NULL,
    clock_in timestamp without time zone,
    clock_out timestamp without time zone,
    clock_in_method character varying DEFAULT 'web'::character varying,
    break_start timestamp without time zone,
    break_end timestamp without time zone,
    hours_worked numeric(4,2),
    status character varying DEFAULT 'present'::character varying,
    location text,
    device_info text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: attendance_records_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.attendance_records_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: attendance_records_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.attendance_records_id_seq OWNED BY public.attendance_records.id;


--
-- Name: break_management; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.break_management (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    type character varying(100) NOT NULL,
    start_time character varying(20),
    end_time character varying(20),
    duration character varying(50),
    organization_id integer,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: break_management_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.break_management_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: break_management_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.break_management_id_seq OWNED BY public.break_management.id;


--
-- Name: business_hours; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.business_hours (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    type character varying(100) NOT NULL,
    units_of_measure character varying(100),
    start_time character varying(20),
    end_time character varying(20),
    organization_id integer,
    created_at timestamp without time zone DEFAULT now(),
    quantity numeric(10,2)
);


--
-- Name: business_hours_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.business_hours_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: business_hours_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.business_hours_id_seq OWNED BY public.business_hours.id;


--
-- Name: communication_channels; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.communication_channels (
    id integer NOT NULL,
    organization_id integer,
    email boolean DEFAULT false,
    whatsapp boolean DEFAULT false,
    sms boolean DEFAULT false,
    in_app boolean DEFAULT false,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: communication_channels_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.communication_channels_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: communication_channels_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.communication_channels_id_seq OWNED BY public.communication_channels.id;


--
-- Name: departments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.departments (
    id integer NOT NULL,
    organization_id integer,
    name character varying NOT NULL,
    manager_id character varying,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: departments_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.departments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: departments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.departments_id_seq OWNED BY public.departments.id;


--
-- Name: employee_shifts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.employee_shifts (
    id integer NOT NULL,
    user_id character varying,
    shift_id integer,
    effective_date date NOT NULL,
    end_date date,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: employee_shifts_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.employee_shifts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: employee_shifts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.employee_shifts_id_seq OWNED BY public.employee_shifts.id;


--
-- Name: geofence_locations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.geofence_locations (
    id integer NOT NULL,
    organization_id integer,
    name character varying NOT NULL,
    latitude numeric(10,8) NOT NULL,
    longitude numeric(11,8) NOT NULL,
    radius integer NOT NULL,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: geofence_locations_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.geofence_locations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: geofence_locations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.geofence_locations_id_seq OWNED BY public.geofence_locations.id;


--
-- Name: leave_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.leave_requests (
    id integer NOT NULL,
    user_id character varying,
    leave_type character varying NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    reason text,
    status character varying DEFAULT 'pending'::character varying,
    approved_by character varying,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: leave_requests_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.leave_requests_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: leave_requests_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.leave_requests_id_seq OWNED BY public.leave_requests.id;


--
-- Name: organizations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.organizations (
    id integer NOT NULL,
    name character varying NOT NULL,
    address text,
    timezone character varying DEFAULT 'UTC'::character varying,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: organizations_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.organizations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: organizations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.organizations_id_seq OWNED BY public.organizations.id;


--
-- Name: recording_modes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.recording_modes (
    id integer NOT NULL,
    organization_id integer DEFAULT 68 NOT NULL,
    category character varying(100) NOT NULL,
    type character varying(100) NOT NULL,
    sub_type jsonb DEFAULT '[]'::jsonb,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    is_active boolean DEFAULT true,
    created_by character varying,
    updated_by character varying
);


--
-- Name: recording_modes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.recording_modes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: recording_modes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.recording_modes_id_seq OWNED BY public.recording_modes.id;


--
-- Name: roles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.roles (
    id integer NOT NULL,
    organization_id integer NOT NULL,
    name character varying(100) NOT NULL,
    permissions jsonb NOT NULL,
    apply_role_to jsonb,
    assigned_count integer DEFAULT 0,
    is_default boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: roles_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.roles_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: roles_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.roles_id_seq OWNED BY public.roles.id;


--
-- Name: sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sessions (
    sid character varying NOT NULL,
    sess jsonb NOT NULL,
    expire timestamp without time zone NOT NULL
);


--
-- Name: shifts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.shifts (
    id integer NOT NULL,
    organization_id integer,
    name character varying NOT NULL,
    start_time time without time zone NOT NULL,
    end_time time without time zone NOT NULL,
    break_duration integer DEFAULT 60,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: shifts_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.shifts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: shifts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.shifts_id_seq OWNED BY public.shifts.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id character varying NOT NULL,
    email character varying,
    first_name character varying,
    last_name character varying,
    profile_image_url character varying,
    role character varying DEFAULT 'employee'::character varying NOT NULL,
    department character varying,
    employee_id character varying,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: working_methods; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.working_methods (
    id integer NOT NULL,
    organization_id integer,
    name character varying(100) NOT NULL,
    type character varying(50) NOT NULL,
    description text NOT NULL,
    requires_approval boolean DEFAULT false,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    hybrid_config jsonb
);


--
-- Name: working_methods_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.working_methods_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: working_methods_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.working_methods_id_seq OWNED BY public.working_methods.id;


--
-- Name: attendance_config id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_config ALTER COLUMN id SET DEFAULT nextval('public.attendance_config_id_seq'::regclass);


--
-- Name: attendance_cutoff id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_cutoff ALTER COLUMN id SET DEFAULT nextval('public.attendance_cutoff_id_seq'::regclass);


--
-- Name: attendance_frameworks id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_frameworks ALTER COLUMN id SET DEFAULT nextval('public.attendance_frameworks_id_seq'::regclass);


--
-- Name: attendance_notifications id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_notifications ALTER COLUMN id SET DEFAULT nextval('public.attendance_notifications_id_seq'::regclass);


--
-- Name: attendance_process_scheduler id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_process_scheduler ALTER COLUMN id SET DEFAULT nextval('public.attendance_process_scheduler_id_seq'::regclass);


--
-- Name: attendance_records id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_records ALTER COLUMN id SET DEFAULT nextval('public.attendance_records_id_seq'::regclass);


--
-- Name: break_management id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.break_management ALTER COLUMN id SET DEFAULT nextval('public.break_management_id_seq'::regclass);


--
-- Name: business_hours id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_hours ALTER COLUMN id SET DEFAULT nextval('public.business_hours_id_seq'::regclass);


--
-- Name: communication_channels id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.communication_channels ALTER COLUMN id SET DEFAULT nextval('public.communication_channels_id_seq'::regclass);


--
-- Name: departments id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.departments ALTER COLUMN id SET DEFAULT nextval('public.departments_id_seq'::regclass);


--
-- Name: employee_shifts id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_shifts ALTER COLUMN id SET DEFAULT nextval('public.employee_shifts_id_seq'::regclass);


--
-- Name: geofence_locations id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.geofence_locations ALTER COLUMN id SET DEFAULT nextval('public.geofence_locations_id_seq'::regclass);


--
-- Name: leave_requests id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_requests ALTER COLUMN id SET DEFAULT nextval('public.leave_requests_id_seq'::regclass);


--
-- Name: organizations id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organizations ALTER COLUMN id SET DEFAULT nextval('public.organizations_id_seq'::regclass);


--
-- Name: recording_modes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recording_modes ALTER COLUMN id SET DEFAULT nextval('public.recording_modes_id_seq'::regclass);


--
-- Name: roles id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.roles ALTER COLUMN id SET DEFAULT nextval('public.roles_id_seq'::regclass);


--
-- Name: shifts id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shifts ALTER COLUMN id SET DEFAULT nextval('public.shifts_id_seq'::regclass);


--
-- Name: working_methods id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.working_methods ALTER COLUMN id SET DEFAULT nextval('public.working_methods_id_seq'::regclass);


--
-- Data for Name: attendance_config; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.attendance_config (id, organization_id, config_type, config_data, is_active, created_at, updated_at) FROM stdin;
1	68	period_shift	{"mode": "multiple", "endDate": "31-Dec-2025", "savedAt": "2025-08-18T11:37:00.000Z", "shiftType": "multiple", "startDate": "01-Jan-2025", "periodType": "calendar_year", "shiftCount": 3, "shiftNames": ["Morning Shift", "Afternoon Shift", "Night Shift"], "organizationId": 68}	t	2025-08-18 11:36:56.656	2025-08-18 11:36:56.656
\.


--
-- Data for Name: attendance_cutoff; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.attendance_cutoff (id, organization_id, pay_period, month, year, cutoff_date, grace_days, deadline_for_registration, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: attendance_frameworks; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.attendance_frameworks (id, organization_id, name, description, effective_date, end_date, shift_id, shift_name, work_pattern, business_hours_id, break_management_id, working_method_ids, punctuality_rules, recording_mode_ids, communication_channel_id, attendance_process_scheduler_id, assigned_employee_ids, reporting_manager_id, status, is_active, created_at, updated_at) FROM stdin;
4	68	Test Draft	{"businessHours":"Test Custom","breaks":["Coffee Break"],"attendanceScheduler":"Test 1","selectedWorkingMethods":[6],"selectedNotificationRules":[7],"recordingModes":[5],"notifications":{"inApp":[],"email":[]},"employeeCount":1,"assignedEmployees":[""]}	2025-01-01	2025-12-31	\N	Afternoon Shift	\N	\N	\N	"[6]"	"{\\"graceTime\\":15,\\"lateMarkAfter\\":30,\\"halfDayAfter\\":240,\\"absentAfter\\":480}"	"[]"	\N	\N	"[\\"\\"]"	\N	published	t	2025-09-02 11:56:09.373147	2025-09-02 12:41:51.652
1	68	New Framework	{"businessHours":"New Custom","breaks":["Lunch Break","Coffee Break"],"attendanceScheduler":"Test Weekly","selectedWorkingMethods":[6,4],"selectedNotificationRules":[8,5,4],"recordingModes":[8,9,5],"notifications":{"inApp":[],"email":[]},"employeeCount":44,"assignedEmployees":["120","113","116","119","126","118","056","135","127","122","124","063","001","108","076","087","134","110","136","104","027","125","121","129","130","131","132","133","1023","1024","137","138","1025","139","145","1026","140","141","142","143","144","1027","146","147"]}	2025-01-01	2025-12-31	\N	Morning Shift	\N	\N	\N	"[6,4]"	"{\\"graceTime\\":15,\\"lateMarkAfter\\":30,\\"halfDayAfter\\":240,\\"absentAfter\\":480}"	"[]"	\N	\N	"[\\"120\\",\\"113\\",\\"116\\",\\"119\\",\\"126\\",\\"118\\",\\"056\\",\\"135\\",\\"127\\",\\"122\\",\\"124\\",\\"063\\",\\"001\\",\\"108\\",\\"076\\",\\"087\\",\\"134\\",\\"110\\",\\"136\\",\\"104\\",\\"027\\",\\"125\\",\\"121\\",\\"129\\",\\"130\\",\\"131\\",\\"132\\",\\"133\\",\\"1023\\",\\"1024\\",\\"137\\",\\"138\\",\\"1025\\",\\"139\\",\\"145\\",\\"1026\\",\\"140\\",\\"141\\",\\"142\\",\\"143\\",\\"144\\",\\"1027\\",\\"146\\",\\"147\\"]"	\N	published	t	2025-08-19 04:18:59.079679	2025-09-02 12:47:37.597
5	68	Test Mobile	{"businessHours":"Test Validation","breaks":["Coffee Break","Lunch Break"],"attendanceScheduler":"Test API Direct","workMethod":"","selectedWorkingMethods":[],"selectedNotificationRules":[],"recordingModes":[],"notifications":{"inApp":[],"email":[]},"employeeCount":0,"assignedEmployees":[]}	2025-01-01	2025-09-04	\N	Morning Shift	\N	\N	\N	"[]"	"{\\"graceTime\\":15,\\"lateMarkAfter\\":30,\\"halfDayAfter\\":240,\\"absentAfter\\":480}"	"[]"	\N	\N	"[]"	\N	Draft	t	2025-09-04 04:55:19.759392	2025-09-04 04:55:19.759392
6	68	Test Mobile	{"businessHours":"Test Validation","breaks":["Coffee Break","Lunch Break"],"attendanceScheduler":"Test API Direct","workMethod":"","selectedWorkingMethods":[],"selectedNotificationRules":[],"recordingModes":[],"notifications":{"inApp":[],"email":[]},"employeeCount":0,"assignedEmployees":[]}	2025-01-01	2025-09-04	\N	Morning Shift	\N	\N	\N	"[]"	"{\\"graceTime\\":15,\\"lateMarkAfter\\":30,\\"halfDayAfter\\":240,\\"absentAfter\\":480}"	"[]"	\N	\N	"[]"	\N	Draft	t	2025-09-04 04:55:20.12634	2025-09-04 04:55:20.12634
7	68	TEst	{"businessHours":"Test Validation","breaks":["Coffee Break"],"attendanceScheduler":"Test API Direct","workMethod":"","selectedWorkingMethods":[],"selectedNotificationRules":[8],"recordingModes":[],"notifications":{"inApp":[],"email":[]},"employeeCount":0,"assignedEmployees":[]}	2025-09-04	2025-09-30	\N	Morning Shift	\N	\N	\N	"[6]"	"{\\"graceTime\\":15,\\"lateMarkAfter\\":30,\\"halfDayAfter\\":240,\\"absentAfter\\":480}"	"[]"	\N	\N	"[]"	\N	Draft	t	2025-09-04 05:24:41.351571	2025-09-04 05:24:41.351571
\.


--
-- Data for Name: attendance_notifications; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.attendance_notifications (id, organization_id, rule_name, condition_type, condition_value, condition_unit, number_of_instances, period, calendar_months, outcome_type, select_outcome, message, is_active, created_by, updated_by, created_at, updated_at, condition_operator, reset_behavior, lop_days, bonus_amount, comp_off_days, deduct_leave_days, leave_type, condition_operator2, condition_value2) FROM stdin;
2	68	Bhupi Rule	Late by	15	minutes	every	\N	{Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec}	penalty	LOP	grhfnfjg	t	\N	\N	2025-08-01 09:16:34.222033	2025-08-01 09:16:34.222033	>	\N	0.25	\N	\N	\N	\N	\N	\N
3	68	Absent Rule	Absent for	1	days	every	\N	{Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec}	penalty	Send notification	You were marked as absent yesterday	t	\N	\N	2025-08-01 09:47:09.952557	2025-08-01 09:47:09.952557	=	\N	\N	\N	\N	\N	\N	\N	\N
4	68	Reward Rule 	Early by	15	minutes	every	\N	{}	reward	Bonus	Congrats	t	\N	\N	2025-08-01 09:48:41.727626	2025-08-01 09:48:41.727626	>=	\N	\N	100.00	\N	\N	\N	\N	\N
5	68	Late every 30 days	Late by	15	minutes	3	Within 30 days	{Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec}	penalty	Deduct leave balance	Terrible behaviour	t	\N	\N	2025-08-01 09:50:24.704362	2025-08-01 09:50:24.704362	>	\N	\N	\N	\N	0.50	Privilege leave	\N	\N
7	68	Test Rule	Late by	1	minutes	2	\N	{}	reward	Bonus	Test	t	\N	\N	2025-08-01 11:36:38.086127	2025-08-01 11:36:38.086127	=	\N	0.25	100000.00	\N	\N	\N	\N	\N
8	68	Test double rule	Clocked out earlier by	15	minutes	7	Within a calendar year	{Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec}	penalty	LOP	Don't clock out so early	t	\N	\N	2025-08-13 09:05:44.750007	2025-08-13 09:05:44.750007	>	\N	0.50	\N	\N	\N	\N	<=	45
\.


--
-- Data for Name: attendance_process_scheduler; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.attendance_process_scheduler (id, organization_id, name, type, frequency, slots, optional_checkbox, is_active, created_at, updated_at, day_of_week, created_by, updated_by) FROM stdin;
1	68	Test API Direct	Daily	2	[{"hour": 12, "minute": 0, "period": "AM"}, {"hour": 12, "minute": 30, "period": "AM"}]	f	t	2025-07-31 06:59:44.539113	2025-07-31 07:08:18.979	{}	\N	\N
3	68	Test Weekly	Daily	1	[{"hour": 12, "minute": 0, "period": "AM"}]	f	t	2025-07-31 07:07:58.541005	2025-07-31 07:08:39.583	{Monday}	\N	\N
2	68	Test 1	Daily	8	[{"hour": 12, "minute": 0, "period": "AM"}, {"hour": 12, "minute": 30, "period": "AM"}, {"hour": 1, "minute": 0, "period": "AM"}, {"hour": 1, "minute": 30, "period": "AM"}, {"hour": 2, "minute": 0, "period": "AM"}, {"hour": 2, "minute": 30, "period": "AM"}, {"hour": 3, "minute": 0, "period": "AM"}, {"hour": 3, "minute": 30, "period": "AM"}]	f	t	2025-07-31 07:05:43.012606	2025-07-31 07:10:06.843	{Monday}	\N	\N
4	68	Test Dup	Daily	2	[{"hour": 12, "minute": 0, "period": "AM"}, {"hour": 12, "minute": 30, "period": "AM"}]	f	t	2025-07-31 07:14:53.227349	2025-07-31 07:14:53.227349	{}	\N	\N
5	68	Test Weekly Dup	Weekly	2	[{"hour": 12, "minute": 0, "period": "AM"}, {"hour": 12, "minute": 30, "period": "AM"}]	t	t	2025-07-31 07:15:38.229307	2025-07-31 07:30:50.772	{Monday,Saturday}	\N	\N
6	68	Test Weekly New	Weekly	1	[{"hour": 12, "minute": 0, "period": "AM"}]	t	t	2025-08-18 12:13:03.885519	2025-08-18 12:13:03.885519	{Monday,Wednesday,Friday,Sunday,Tuesday,Thursday,Saturday}	\N	\N
\.


--
-- Data for Name: attendance_records; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.attendance_records (id, user_id, organization_id, date, clock_in, clock_out, clock_in_method, break_start, break_end, hours_worked, status, location, device_info, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: break_management; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.break_management (id, name, type, start_time, end_time, duration, organization_id, created_at) FROM stdin;
1	Lunch Break	fixed	12:00 PM	01:00 PM	60	13	2025-07-29 11:07:42.90774
4	Coffee Breas	flexible	\N	\N	15	13	2025-07-31 11:08:56.172094
5	Coffee Break	flexible	\N	\N	15	13	2025-07-31 12:12:42.690842
\.


--
-- Data for Name: business_hours; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.business_hours (id, name, type, units_of_measure, start_time, end_time, organization_id, created_at, quantity) FROM stdin;
5	Test Validation	quantity	litres	\N	\N	13	2025-07-29 10:25:57.879993	\N
6	Test Custom	custom	litres	9:30 AM	6:30 PM	13	2025-07-29 10:26:26.807224	\N
7	TEst Clear Form	custom	kg	8:00 PM	9:00 AM	13	2025-07-29 10:29:17.053323	\N
8	Resolve Hours	business-hours	\N	9:30 AM	6:30 PM	13	2025-07-29 10:31:25.187828	\N
10	Quantity	quantity	pieces	\N	\N	13	2025-07-29 10:34:01.364875	2.00
11	Resolve Hours Test	business-hours	\N	9:30 AM	6:30 PM	13	2025-07-31 11:08:08.80499	\N
12	New Custom	custom	kg	9:30 AM	6:30 PM	13	2025-08-18 11:55:28.246192	5.00
\.


--
-- Data for Name: communication_channels; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.communication_channels (id, organization_id, email, whatsapp, sms, in_app, is_active, created_at, updated_at) FROM stdin;
1	68	t	f	f	t	t	2025-07-31 09:08:17.579669	2025-09-01 11:39:03.899117
\.


--
-- Data for Name: departments; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.departments (id, organization_id, name, manager_id, created_at) FROM stdin;
\.


--
-- Data for Name: employee_shifts; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.employee_shifts (id, user_id, shift_id, effective_date, end_date, created_at) FROM stdin;
\.


--
-- Data for Name: geofence_locations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.geofence_locations (id, organization_id, name, latitude, longitude, radius, is_active, created_at) FROM stdin;
\.


--
-- Data for Name: leave_requests; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.leave_requests (id, user_id, leave_type, start_date, end_date, reason, status, approved_by, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: organizations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.organizations (id, name, address, timezone, created_at) FROM stdin;
13	Test Organization	123 Test Street	UTC	2025-07-29 10:13:27.337998
68	RESOLVE Organization	456 RESOLVE Street	UTC	2025-07-29 10:13:33.434798
1	Default Organization	789 Default Avenue	UTC	2025-07-29 10:13:33.434798
2	Sample Organization	321 Sample Lane	UTC	2025-07-29 10:13:33.434798
\.


--
-- Data for Name: recording_modes; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.recording_modes (id, organization_id, category, type, sub_type, created_at, updated_at, is_active, created_by, updated_by) FROM stdin;
1	68	GPS based	Geotag	["Movement Tracking", "Image Capture"]	2025-07-31 05:06:53.013703	2025-07-31 05:08:19.078	f	\N	\N
2	68	Card based	Swipe Card	[]	2025-07-31 05:06:53.013703	2025-07-31 05:08:27.724	f	\N	\N
5	68	Network based	IP Based with Geofence	[]	2025-07-31 05:11:50.792533	2025-07-31 05:11:50.792533	t	\N	\N
3	68	Network based	IP Based	[]	2025-07-31 05:06:53.013703	2025-07-31 05:14:00.31	f	\N	\N
8	68	GPS based	Geotag	["Image Capture"]	2025-07-31 05:26:54.976979	2025-07-31 05:27:11.146	t	\N	\N
9	68	GPS based	Geofence	["Image Capture"]	2025-07-31 05:27:25.345077	2025-07-31 05:27:25.345077	t	\N	\N
\.


--
-- Data for Name: roles; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.roles (id, organization_id, name, permissions, apply_role_to, assigned_count, is_default, created_at, updated_at) FROM stdin;
1	68	Admin	{"Roles": "Modify", "Reports": "Modify", "Workflow": "Modify", "Dashboard": "Modify", "Mark Attendance": "Modify", "Overtime Summary": "Modify", "History Migration": "Modify", "Optional Holidays": "Modify", "Roster Management": "Modify", "Attendance Cut Off": "Modify", "Attendance Framework": "Modify", "Attendance For Payrun": "Modify", "Geo-Fence Configuration": "Modify", "Attendance Configuration": "Modify", "Modifications & Approvals": "Modify", "Provisional Attendance Data": "Modify"}	{}	0	t	2025-08-19 10:46:28.301216	2025-08-19 10:46:28.301216
2	68	Reporting Manager	{"Reports": "Modify", "Dashboard": "Modify", "Mark Attendance": "Modify", "Overtime Summary": "Modify", "History Migration": "Modify", "Optional Holidays": "Modify", "Roster Management": "Modify", "Attendance Cut Off": "View", "Attendance Framework": "View", "Attendance For Payrun": "Modify", "Modifications & Approvals": "Modify", "Provisional Attendance Data": "Modify"}	{}	0	t	2025-08-19 10:46:28.306576	2025-08-19 10:46:28.306576
3	68	Employee	{"Dashboard": "Modify", "Mark Attendance": "Modify", "Optional Holidays": "Modify"}	{}	0	t	2025-08-19 10:46:28.309797	2025-08-19 10:46:28.309797
\.


--
-- Data for Name: sessions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.sessions (sid, sess, expire) FROM stdin;
\.


--
-- Data for Name: shifts; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.shifts (id, organization_id, name, start_time, end_time, break_duration, is_active, created_at) FROM stdin;
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users (id, email, first_name, last_name, profile_image_url, role, department, employee_id, is_active, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: working_methods; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.working_methods (id, organization_id, name, type, description, requires_approval, is_active, created_at, updated_at, hybrid_config) FROM stdin;
1	68	Test Working method	WFH	Work from home option	t	t	2025-07-30 09:58:24.664676	2025-07-30 09:58:24.664676	\N
3	68	Test Hybrid Fixed	Hybrid	Testing hybrid config storage	f	t	2025-07-30 10:14:54.820794	2025-07-30 10:14:54.820794	{"monthlyConfig": [{"days": ["Monday", "Tuesday"], "comment": "First two days office", "instances": ["Week 1", "Week 2"], "workingType": "Office"}], "allowEmployeeChoice": false}
2	68	Test Hybrid Updated	Hybrid	Updated with hybrid config	t	t	2025-07-30 10:06:23.788088	2025-07-30 10:15:07.606678	{"minimumOfficeDays": 3, "allowEmployeeChoice": true}
4	68	Test New Hybrid	Hybrid		f	t	2025-07-30 10:19:43.930398	2025-07-30 10:19:43.930398	{"minimumOfficeDays": 2, "allowEmployeeChoice": true}
5	68	Test New Hybrid 2	Hybrid		f	t	2025-07-30 10:24:03.958931	2025-07-30 10:24:41.465691	{"minimumOfficeDays": 4, "allowEmployeeChoice": true}
6	68	Test NO Choose office	Hybrid		f	t	2025-07-30 10:26:47.72002	2025-07-30 10:26:47.72002	{"monthlyConfig": [{"days": ["Mon", "Wed", "Fri"], "comment": "The Mon and Wed and Fri of the month is in office.", "instances": ["All"], "workingType": "In Office"}], "allowEmployeeChoice": false}
\.


--
-- Name: attendance_config_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.attendance_config_id_seq', 1, true);


--
-- Name: attendance_cutoff_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.attendance_cutoff_id_seq', 1, false);


--
-- Name: attendance_frameworks_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.attendance_frameworks_id_seq', 7, true);


--
-- Name: attendance_notifications_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.attendance_notifications_id_seq', 8, true);


--
-- Name: attendance_process_scheduler_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.attendance_process_scheduler_id_seq', 6, true);


--
-- Name: attendance_records_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.attendance_records_id_seq', 1, false);


--
-- Name: break_management_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.break_management_id_seq', 5, true);


--
-- Name: business_hours_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.business_hours_id_seq', 12, true);


--
-- Name: communication_channels_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.communication_channels_id_seq', 1, true);


--
-- Name: departments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.departments_id_seq', 1, false);


--
-- Name: employee_shifts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.employee_shifts_id_seq', 1, false);


--
-- Name: geofence_locations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.geofence_locations_id_seq', 1, false);


--
-- Name: leave_requests_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.leave_requests_id_seq', 1, false);


--
-- Name: organizations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.organizations_id_seq', 1, false);


--
-- Name: recording_modes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.recording_modes_id_seq', 9, true);


--
-- Name: roles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.roles_id_seq', 3, true);


--
-- Name: shifts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.shifts_id_seq', 1, false);


--
-- Name: working_methods_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.working_methods_id_seq', 7, true);


--
-- Name: attendance_config attendance_config_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_config
    ADD CONSTRAINT attendance_config_pkey PRIMARY KEY (id);


--
-- Name: attendance_cutoff attendance_cutoff_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_cutoff
    ADD CONSTRAINT attendance_cutoff_pkey PRIMARY KEY (id);


--
-- Name: attendance_frameworks attendance_frameworks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_frameworks
    ADD CONSTRAINT attendance_frameworks_pkey PRIMARY KEY (id);


--
-- Name: attendance_notifications attendance_notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_notifications
    ADD CONSTRAINT attendance_notifications_pkey PRIMARY KEY (id);


--
-- Name: attendance_process_scheduler attendance_process_scheduler_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_process_scheduler
    ADD CONSTRAINT attendance_process_scheduler_pkey PRIMARY KEY (id);


--
-- Name: attendance_records attendance_records_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_records
    ADD CONSTRAINT attendance_records_pkey PRIMARY KEY (id);


--
-- Name: break_management break_management_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.break_management
    ADD CONSTRAINT break_management_pkey PRIMARY KEY (id);


--
-- Name: business_hours business_hours_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_hours
    ADD CONSTRAINT business_hours_pkey PRIMARY KEY (id);


--
-- Name: communication_channels communication_channels_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.communication_channels
    ADD CONSTRAINT communication_channels_pkey PRIMARY KEY (id);


--
-- Name: departments departments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_pkey PRIMARY KEY (id);


--
-- Name: employee_shifts employee_shifts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_shifts
    ADD CONSTRAINT employee_shifts_pkey PRIMARY KEY (id);


--
-- Name: geofence_locations geofence_locations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.geofence_locations
    ADD CONSTRAINT geofence_locations_pkey PRIMARY KEY (id);


--
-- Name: leave_requests leave_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_requests
    ADD CONSTRAINT leave_requests_pkey PRIMARY KEY (id);


--
-- Name: organizations organizations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organizations
    ADD CONSTRAINT organizations_pkey PRIMARY KEY (id);


--
-- Name: recording_modes recording_modes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recording_modes
    ADD CONSTRAINT recording_modes_pkey PRIMARY KEY (id);


--
-- Name: roles roles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_pkey PRIMARY KEY (id);


--
-- Name: sessions sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_pkey PRIMARY KEY (sid);


--
-- Name: shifts shifts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shifts
    ADD CONSTRAINT shifts_pkey PRIMARY KEY (id);


--
-- Name: users users_email_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_unique UNIQUE (email);


--
-- Name: users users_employee_id_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_employee_id_unique UNIQUE (employee_id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: working_methods working_methods_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.working_methods
    ADD CONSTRAINT working_methods_pkey PRIMARY KEY (id);


--
-- Name: IDX_session_expire; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_session_expire" ON public.sessions USING btree (expire);


--
-- Name: attendance_notifications_org_active_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX attendance_notifications_org_active_idx ON public.attendance_notifications USING btree (organization_id, is_active);


--
-- Name: idx_recording_modes_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_recording_modes_category ON public.recording_modes USING btree (category);


--
-- Name: idx_recording_modes_org_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_recording_modes_org_active ON public.recording_modes USING btree (organization_id, is_active);


--
-- Name: unique_recording_mode_per_org_active; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX unique_recording_mode_per_org_active ON public.recording_modes USING btree (organization_id, category, type) WHERE (is_active = true);


--
-- Name: unique_rule_name_per_org; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX unique_rule_name_per_org ON public.attendance_notifications USING btree (organization_id, rule_name, is_active) WHERE (is_active = true);


--
-- Name: attendance_config attendance_config_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_config
    ADD CONSTRAINT attendance_config_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: attendance_cutoff attendance_cutoff_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_cutoff
    ADD CONSTRAINT attendance_cutoff_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: attendance_frameworks attendance_frameworks_attendance_process_scheduler_id_attendanc; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_frameworks
    ADD CONSTRAINT attendance_frameworks_attendance_process_scheduler_id_attendanc FOREIGN KEY (attendance_process_scheduler_id) REFERENCES public.attendance_process_scheduler(id);


--
-- Name: attendance_frameworks attendance_frameworks_break_management_id_break_management_id_f; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_frameworks
    ADD CONSTRAINT attendance_frameworks_break_management_id_break_management_id_f FOREIGN KEY (break_management_id) REFERENCES public.break_management(id);


--
-- Name: attendance_frameworks attendance_frameworks_business_hours_id_business_hours_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_frameworks
    ADD CONSTRAINT attendance_frameworks_business_hours_id_business_hours_id_fk FOREIGN KEY (business_hours_id) REFERENCES public.business_hours(id);


--
-- Name: attendance_frameworks attendance_frameworks_communication_channel_id_communication_ch; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_frameworks
    ADD CONSTRAINT attendance_frameworks_communication_channel_id_communication_ch FOREIGN KEY (communication_channel_id) REFERENCES public.communication_channels(id);


--
-- Name: attendance_frameworks attendance_frameworks_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_frameworks
    ADD CONSTRAINT attendance_frameworks_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: attendance_frameworks attendance_frameworks_reporting_manager_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_frameworks
    ADD CONSTRAINT attendance_frameworks_reporting_manager_id_users_id_fk FOREIGN KEY (reporting_manager_id) REFERENCES public.users(id);


--
-- Name: attendance_frameworks attendance_frameworks_shift_id_shifts_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_frameworks
    ADD CONSTRAINT attendance_frameworks_shift_id_shifts_id_fk FOREIGN KEY (shift_id) REFERENCES public.shifts(id);


--
-- Name: attendance_process_scheduler attendance_process_scheduler_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_process_scheduler
    ADD CONSTRAINT attendance_process_scheduler_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: attendance_process_scheduler attendance_process_scheduler_organization_id_organizations_id_f; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_process_scheduler
    ADD CONSTRAINT attendance_process_scheduler_organization_id_organizations_id_f FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: attendance_process_scheduler attendance_process_scheduler_updated_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_process_scheduler
    ADD CONSTRAINT attendance_process_scheduler_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES public.users(id);


--
-- Name: attendance_records attendance_records_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_records
    ADD CONSTRAINT attendance_records_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: attendance_records attendance_records_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_records
    ADD CONSTRAINT attendance_records_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: break_management break_management_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.break_management
    ADD CONSTRAINT break_management_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: business_hours business_hours_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_hours
    ADD CONSTRAINT business_hours_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: communication_channels communication_channels_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.communication_channels
    ADD CONSTRAINT communication_channels_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: departments departments_manager_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_manager_id_users_id_fk FOREIGN KEY (manager_id) REFERENCES public.users(id);


--
-- Name: departments departments_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: employee_shifts employee_shifts_shift_id_shifts_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_shifts
    ADD CONSTRAINT employee_shifts_shift_id_shifts_id_fk FOREIGN KEY (shift_id) REFERENCES public.shifts(id);


--
-- Name: employee_shifts employee_shifts_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_shifts
    ADD CONSTRAINT employee_shifts_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: geofence_locations geofence_locations_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.geofence_locations
    ADD CONSTRAINT geofence_locations_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: leave_requests leave_requests_approved_by_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_requests
    ADD CONSTRAINT leave_requests_approved_by_users_id_fk FOREIGN KEY (approved_by) REFERENCES public.users(id);


--
-- Name: leave_requests leave_requests_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_requests
    ADD CONSTRAINT leave_requests_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: recording_modes recording_modes_created_by_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recording_modes
    ADD CONSTRAINT recording_modes_created_by_users_id_fk FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: recording_modes recording_modes_updated_by_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recording_modes
    ADD CONSTRAINT recording_modes_updated_by_users_id_fk FOREIGN KEY (updated_by) REFERENCES public.users(id);


--
-- Name: shifts shifts_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shifts
    ADD CONSTRAINT shifts_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: working_methods working_methods_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.working_methods
    ADD CONSTRAINT working_methods_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- PostgreSQL database dump complete
--

