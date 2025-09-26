CREATE TABLE "attendance_config" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer,
	"config_type" varchar NOT NULL,
	"config_data" jsonb NOT NULL,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "attendance_cutoff" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"pay_period" varchar NOT NULL,
	"month" integer NOT NULL,
	"year" integer NOT NULL,
	"cutoff_date" date NOT NULL,
	"grace_days" integer DEFAULT 0,
	"deadline_for_registration" date,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "attendance_frameworks" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"name" varchar(255) NOT NULL,
	"description" text,
	"effective_date" date,
	"end_date" date,
	"shift_id" integer,
	"shift_name" varchar,
	"work_pattern" varchar,
	"business_hours_id" integer,
	"break_management_id" integer,
	"working_method_ids" jsonb DEFAULT '[]'::jsonb,
	"punctuality_rules" jsonb,
	"recording_mode_ids" jsonb DEFAULT '[]'::jsonb,
	"communication_channel_id" integer,
	"attendance_process_scheduler_id" integer,
	"assignment_mode" varchar DEFAULT 'employee',
	"assigned_employee_ids" jsonb DEFAULT '[]'::jsonb,
	"attribute_conditions" jsonb DEFAULT '[]'::jsonb,
	"manual_overrides" jsonb DEFAULT '{"added":[],"removed":[]}'::jsonb,
	"reporting_manager_id" varchar,
	"status" varchar DEFAULT 'draft',
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "attendance_history_punches" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"migration_id" integer NOT NULL,
	"user_id" varchar NOT NULL,
	"user_name" varchar,
	"date" date NOT NULL,
	"punch_time" timestamp NOT NULL,
	"recording_mode" varchar NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "attendance_history_summary" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"migration_id" integer NOT NULL,
	"user_id" varchar NOT NULL,
	"user_name" varchar,
	"date" date NOT NULL,
	"clock_in_time" timestamp NOT NULL,
	"clock_out_time" timestamp NOT NULL,
	"recording_mode" varchar NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "attendance_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"org_id" integer NOT NULL,
	"employee_id" varchar NOT NULL,
	"employee_number" varchar NOT NULL,
	"date" date DEFAULT CURRENT_DATE NOT NULL,
	"punch_times" timestamp[] DEFAULT '{}' NOT NULL,
	"recording_mode" varchar NOT NULL,
	"source" varchar,
	"source_table" varchar NOT NULL,
	"source_id" integer NOT NULL,
	"is_processed" boolean DEFAULT false,
	"processed_at" timestamp,
	"raw_data" jsonb,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "attendance_notifications" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"rule_name" varchar(30) NOT NULL,
	"condition_type" varchar(100) NOT NULL,
	"condition_operator" varchar(10) DEFAULT '=' NOT NULL,
	"condition_value" integer NOT NULL,
	"condition_operator2" varchar(10),
	"condition_value2" integer,
	"condition_unit" varchar(20) NOT NULL,
	"number_of_instances" varchar(20) DEFAULT '1' NOT NULL,
	"period" varchar(50) NOT NULL,
	"calendar_months" text[] NOT NULL,
	"outcome_type" varchar(20) NOT NULL,
	"select_outcome" varchar(100) NOT NULL,
	"lop_days" numeric(5, 2),
	"bonus_amount" numeric(10, 2),
	"comp_off_days" numeric(5, 2),
	"deduct_leave_days" numeric(5, 2),
	"leave_type" varchar(50),
	"message" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_by" integer,
	"updated_by" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "unique_rule_name_per_org" UNIQUE("organization_id","rule_name","is_active")
);
--> statement-breakpoint
CREATE TABLE "attendance_process_scheduler" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer DEFAULT 68 NOT NULL,
	"name" varchar(30) NOT NULL,
	"type" varchar(10) NOT NULL,
	"frequency" integer NOT NULL,
	"day_of_week" text[],
	"slots" jsonb NOT NULL,
	"optional_checkbox" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"created_by" varchar,
	"updated_by" varchar,
	CONSTRAINT "unique_scheduler_name_per_org" UNIQUE("organization_id","name")
);
--> statement-breakpoint
CREATE TABLE "attendance_register" (
	"id" serial PRIMARY KEY NOT NULL,
	"org_id" integer NOT NULL,
	"employee_id" varchar NOT NULL,
	"employee_number" varchar NOT NULL,
	"attendance_date" date NOT NULL,
	"punch_times" jsonb NOT NULL,
	"total_hours" numeric(5, 2),
	"clock_in" timestamp,
	"clock_out" timestamp,
	"status" varchar DEFAULT 'present',
	"source_log_ids" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "attendance_register_unique" UNIQUE("org_id","employee_number","attendance_date")
);
--> statement-breakpoint
CREATE TABLE "biometric_data" (
	"id" serial PRIMARY KEY NOT NULL,
	"org_id" integer NOT NULL,
	"employee_id" varchar NOT NULL,
	"employee_number" varchar NOT NULL,
	"device_id" varchar NOT NULL,
	"punch_time" timestamp NOT NULL,
	"biometric_type" varchar NOT NULL,
	"confidence" numeric(5, 2),
	"raw_data" jsonb,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "break_management" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"type" varchar(100) NOT NULL,
	"start_time" varchar(20),
	"end_time" varchar(20),
	"duration" varchar(50),
	"organization_id" integer,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "business_hours" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"type" varchar(100) NOT NULL,
	"units_of_measure" varchar(100),
	"quantity" numeric(10, 2),
	"start_time" varchar(20),
	"end_time" varchar(20),
	"organization_id" integer,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "communication_channels" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer,
	"email" boolean DEFAULT false,
	"whatsapp" boolean DEFAULT false,
	"sms" boolean DEFAULT false,
	"in_app" boolean DEFAULT false,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "departments" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer,
	"name" varchar NOT NULL,
	"manager_id" varchar,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "employee_shifts" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" varchar,
	"shift_id" integer,
	"effective_date" date NOT NULL,
	"end_date" date,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "geofence_attendance" (
	"id" serial PRIMARY KEY NOT NULL,
	"org_id" integer NOT NULL,
	"employee_id" varchar NOT NULL,
	"employee_number" varchar NOT NULL,
	"date" date DEFAULT CURRENT_DATE NOT NULL,
	"geofence_records" jsonb DEFAULT '[]' NOT NULL,
	"total_time_spent" integer DEFAULT 0,
	"is_processed" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "geofence_locations" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer,
	"name" varchar NOT NULL,
	"latitude" numeric(10, 8) NOT NULL,
	"longitude" numeric(11, 8) NOT NULL,
	"radius" integer,
	"geofence_type" varchar DEFAULT 'circle',
	"polygon_coordinates" jsonb,
	"is_active" boolean DEFAULT true,
	"assignment_mode" varchar DEFAULT 'all',
	"assigned_employee_ids" jsonb DEFAULT '[]'::jsonb,
	"attribute_conditions" jsonb DEFAULT '[]'::jsonb,
	"manual_overrides" jsonb DEFAULT '{"added":[],"removed":[]}'::jsonb,
	"is_draft" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "manual_web_entry" (
	"id" serial PRIMARY KEY NOT NULL,
	"org_id" integer NOT NULL,
	"employee_id" varchar NOT NULL,
	"employee_number" varchar NOT NULL,
	"date" date DEFAULT CURRENT_DATE NOT NULL,
	"punch_times" timestamp[] DEFAULT '{}' NOT NULL,
	"recording_mode" varchar NOT NULL,
	"method" varchar NOT NULL,
	"location" text,
	"device_info" text,
	"raw_data" jsonb,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "map_api_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer,
	"type" varchar NOT NULL,
	"endpoint" varchar NOT NULL,
	"status" varchar NOT NULL,
	"details" text,
	"response" jsonb,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "migration_audit" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"uploaded_by" varchar NOT NULL,
	"file_name" varchar NOT NULL,
	"migration_type" varchar NOT NULL,
	"total_records" integer NOT NULL,
	"successful_records" integer NOT NULL,
	"failed_records" integer NOT NULL,
	"status" varchar NOT NULL,
	"error_report" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "organizations" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar NOT NULL,
	"address" text,
	"timezone" varchar DEFAULT 'UTC',
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "other_punch_data" (
	"id" serial PRIMARY KEY NOT NULL,
	"org_id" integer NOT NULL,
	"employee_id" varchar NOT NULL,
	"employee_number" varchar NOT NULL,
	"punch_time" timestamp NOT NULL,
	"recording_mode" varchar NOT NULL,
	"source_system" varchar,
	"external_id" varchar,
	"raw_data" jsonb,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "punch_data" (
	"id" serial PRIMARY KEY NOT NULL,
	"org_id" integer NOT NULL,
	"employee_id" varchar NOT NULL,
	"employee_number" varchar NOT NULL,
	"punch_time" timestamp NOT NULL,
	"recording_mode" varchar NOT NULL,
	"location" text,
	"device_info" text,
	"raw_data" jsonb,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "recording_modes" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer DEFAULT 68 NOT NULL,
	"category" varchar(100) NOT NULL,
	"type" varchar(100) NOT NULL,
	"sub_type" jsonb DEFAULT '[]'::jsonb,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"created_by" varchar,
	"updated_by" varchar,
	CONSTRAINT "unique_recording_mode_per_org_active" UNIQUE("organization_id","category","type")
);
--> statement-breakpoint
CREATE TABLE "regularization_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"org_id" integer NOT NULL,
	"employee_number" varchar NOT NULL,
	"request_date" date NOT NULL,
	"request_type" varchar,
	"comments" text,
	"status" varchar DEFAULT 'Pending',
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "role_menu_permissions" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"role_id" integer NOT NULL,
	"menu_key" varchar(100) NOT NULL,
	"can_view" boolean DEFAULT false NOT NULL,
	"can_modify" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "unique_role_menu_permission" UNIQUE("organization_id","role_id","menu_key")
);
--> statement-breakpoint
CREATE TABLE "roles" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"name" varchar(100) NOT NULL,
	"permissions" jsonb NOT NULL,
	"apply_role_to" jsonb,
	"assigned_count" integer DEFAULT 0,
	"is_default" boolean DEFAULT false,
	"created_by" varchar(50),
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"sid" varchar PRIMARY KEY NOT NULL,
	"sess" jsonb NOT NULL,
	"expire" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shifts" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer,
	"name" varchar NOT NULL,
	"start_time" time NOT NULL,
	"end_time" time NOT NULL,
	"break_duration" integer DEFAULT 60,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" varchar PRIMARY KEY NOT NULL,
	"email" varchar,
	"first_name" varchar,
	"last_name" varchar,
	"profile_image_url" varchar,
	"role" varchar DEFAULT 'employee' NOT NULL,
	"department" varchar,
	"employee_id" varchar,
	"organization_id" integer,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_employee_id_unique" UNIQUE("employee_id")
);
--> statement-breakpoint
CREATE TABLE "workflow_steps" (
	"id" serial PRIMARY KEY NOT NULL,
	"workflow_id" integer NOT NULL,
	"step_number" integer NOT NULL,
	"title" varchar(200) NOT NULL,
	"assigned_role_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"forward_to_next_review" boolean DEFAULT false,
	"auto_approval" boolean DEFAULT false,
	"forward_after_days" integer DEFAULT 0,
	"forward_after_hours" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "workflows" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"workflow_name" varchar(100) NOT NULL,
	"effective_date" date NOT NULL,
	"process" varchar(200) NOT NULL,
	"sub_process" varchar(200) NOT NULL,
	"description" text,
	"employees_involved" varchar(50),
	"created_by" varchar,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "working_method_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"org_id" integer NOT NULL,
	"employee_number" varchar NOT NULL,
	"request_name" varchar,
	"request_type" varchar,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"reason" text,
	"status" varchar DEFAULT 'Pending',
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "working_methods" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer,
	"name" varchar(100) NOT NULL,
	"type" varchar(50) NOT NULL,
	"description" text NOT NULL,
	"requires_approval" boolean DEFAULT false,
	"hybrid_config" jsonb,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "attendance_config" ADD CONSTRAINT "attendance_config_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_cutoff" ADD CONSTRAINT "attendance_cutoff_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_frameworks" ADD CONSTRAINT "attendance_frameworks_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_frameworks" ADD CONSTRAINT "attendance_frameworks_shift_id_shifts_id_fk" FOREIGN KEY ("shift_id") REFERENCES "public"."shifts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_frameworks" ADD CONSTRAINT "attendance_frameworks_business_hours_id_business_hours_id_fk" FOREIGN KEY ("business_hours_id") REFERENCES "public"."business_hours"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_frameworks" ADD CONSTRAINT "attendance_frameworks_break_management_id_break_management_id_fk" FOREIGN KEY ("break_management_id") REFERENCES "public"."break_management"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_frameworks" ADD CONSTRAINT "attendance_frameworks_communication_channel_id_communication_channels_id_fk" FOREIGN KEY ("communication_channel_id") REFERENCES "public"."communication_channels"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_frameworks" ADD CONSTRAINT "attendance_frameworks_attendance_process_scheduler_id_attendance_process_scheduler_id_fk" FOREIGN KEY ("attendance_process_scheduler_id") REFERENCES "public"."attendance_process_scheduler"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_frameworks" ADD CONSTRAINT "attendance_frameworks_reporting_manager_id_users_id_fk" FOREIGN KEY ("reporting_manager_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_history_punches" ADD CONSTRAINT "attendance_history_punches_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_history_summary" ADD CONSTRAINT "attendance_history_summary_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_logs" ADD CONSTRAINT "attendance_logs_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_process_scheduler" ADD CONSTRAINT "attendance_process_scheduler_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_process_scheduler" ADD CONSTRAINT "attendance_process_scheduler_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_register" ADD CONSTRAINT "attendance_register_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "biometric_data" ADD CONSTRAINT "biometric_data_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "break_management" ADD CONSTRAINT "break_management_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_hours" ADD CONSTRAINT "business_hours_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "communication_channels" ADD CONSTRAINT "communication_channels_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "departments" ADD CONSTRAINT "departments_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "departments" ADD CONSTRAINT "departments_manager_id_users_id_fk" FOREIGN KEY ("manager_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "employee_shifts" ADD CONSTRAINT "employee_shifts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "employee_shifts" ADD CONSTRAINT "employee_shifts_shift_id_shifts_id_fk" FOREIGN KEY ("shift_id") REFERENCES "public"."shifts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "geofence_attendance" ADD CONSTRAINT "geofence_attendance_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "geofence_locations" ADD CONSTRAINT "geofence_locations_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "manual_web_entry" ADD CONSTRAINT "manual_web_entry_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "map_api_logs" ADD CONSTRAINT "map_api_logs_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_audit" ADD CONSTRAINT "migration_audit_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_audit" ADD CONSTRAINT "migration_audit_uploaded_by_users_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "other_punch_data" ADD CONSTRAINT "other_punch_data_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "punch_data" ADD CONSTRAINT "punch_data_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recording_modes" ADD CONSTRAINT "recording_modes_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recording_modes" ADD CONSTRAINT "recording_modes_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "regularization_requests" ADD CONSTRAINT "regularization_requests_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "role_menu_permissions" ADD CONSTRAINT "role_menu_permissions_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "role_menu_permissions" ADD CONSTRAINT "role_menu_permissions_role_id_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roles" ADD CONSTRAINT "roles_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shifts" ADD CONSTRAINT "shifts_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workflow_steps" ADD CONSTRAINT "workflow_steps_workflow_id_workflows_id_fk" FOREIGN KEY ("workflow_id") REFERENCES "public"."workflows"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workflows" ADD CONSTRAINT "workflows_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workflows" ADD CONSTRAINT "workflows_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "working_method_requests" ADD CONSTRAINT "working_method_requests_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "working_methods" ADD CONSTRAINT "working_methods_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "attendance_notifications_org_active_idx" ON "attendance_notifications" USING btree ("organization_id","is_active");--> statement-breakpoint
CREATE INDEX "idx_scheduler_org_active" ON "attendance_process_scheduler" USING btree ("organization_id","is_active");--> statement-breakpoint
CREATE INDEX "idx_scheduler_type" ON "attendance_process_scheduler" USING btree ("type");--> statement-breakpoint
CREATE INDEX "attendance_register_org_employee_date_idx" ON "attendance_register" USING btree ("org_id","employee_number","attendance_date");--> statement-breakpoint
CREATE INDEX "idx_recording_modes_org_active" ON "recording_modes" USING btree ("organization_id","is_active");--> statement-breakpoint
CREATE INDEX "idx_recording_modes_category" ON "recording_modes" USING btree ("category");--> statement-breakpoint
CREATE INDEX "regularization_requests_org_employee_idx" ON "regularization_requests" USING btree ("org_id","employee_number");--> statement-breakpoint
CREATE INDEX "IDX_session_expire" ON "sessions" USING btree ("expire");--> statement-breakpoint
CREATE INDEX "working_method_requests_org_employee_idx" ON "working_method_requests" USING btree ("org_id","employee_number");