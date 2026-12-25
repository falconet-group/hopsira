CREATE TABLE "venue_day_total" (
	"venue_id" uuid NOT NULL,
	"business_day" text NOT NULL,
	"orders" integer DEFAULT 0 NOT NULL,
	"manual" integer DEFAULT 0 NOT NULL,
	"printer" integer DEFAULT 0 NOT NULL,
	"ready_count" integer DEFAULT 0 NOT NULL,
	"wait_seconds" integer DEFAULT 0 NOT NULL,
	"hourly" jsonb NOT NULL,
	CONSTRAINT "venue_day_total_venue_id_business_day_pk" PRIMARY KEY("venue_id","business_day")
);
--> statement-breakpoint
CREATE TABLE "venue_device" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"venue_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "venue_month_report" (
	"venue_id" uuid NOT NULL,
	"month" text NOT NULL,
	"data" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"sent_at" timestamp with time zone,
	"sent_to" text,
	"send_error" text,
	CONSTRAINT "venue_month_report_venue_id_month_pk" PRIMARY KEY("venue_id","month")
);
--> statement-breakpoint
ALTER TABLE "demo_order" ADD COLUMN "note" text;--> statement-breakpoint
ALTER TABLE "demo_order" ADD COLUMN "external_ref" text;--> statement-breakpoint
ALTER TABLE "demo_order" ADD COLUMN "rung_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "demo_venue" ADD COLUMN "kind" text DEFAULT 'demo' NOT NULL;--> statement-breakpoint
ALTER TABLE "demo_venue" ADD COLUMN "name" text;--> statement-breakpoint
ALTER TABLE "demo_venue" ADD COLUMN "timezone" text DEFAULT 'Europe/Istanbul' NOT NULL;--> statement-breakpoint
ALTER TABLE "demo_venue" ADD COLUMN "day_cutoff_minutes" integer DEFAULT 300 NOT NULL;--> statement-breakpoint
ALTER TABLE "demo_venue" ADD COLUMN "default_prep_seconds" integer DEFAULT 180 NOT NULL;--> statement-breakpoint
ALTER TABLE "demo_venue" ADD COLUMN "pin_hash" text;--> statement-breakpoint
ALTER TABLE "demo_venue" ADD COLUMN "owner_email" text;--> statement-breakpoint
ALTER TABLE "demo_venue" ADD COLUMN "intake_key_hash" text;--> statement-breakpoint
ALTER TABLE "demo_venue" ADD COLUMN "receipt_pattern" text;--> statement-breakpoint
ALTER TABLE "demo_venue" ADD COLUMN "intake_last_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "venue_day_total" ADD CONSTRAINT "venue_day_total_venue_id_demo_venue_id_fk" FOREIGN KEY ("venue_id") REFERENCES "public"."demo_venue"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "venue_device" ADD CONSTRAINT "venue_device_venue_id_demo_venue_id_fk" FOREIGN KEY ("venue_id") REFERENCES "public"."demo_venue"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "venue_month_report" ADD CONSTRAINT "venue_month_report_venue_id_demo_venue_id_fk" FOREIGN KEY ("venue_id") REFERENCES "public"."demo_venue"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "venue_device_venue_idx" ON "venue_device" USING btree ("venue_id");--> statement-breakpoint
CREATE UNIQUE INDEX "demo_order_external_ref" ON "demo_order" USING btree ("venue_id","external_ref") WHERE "demo_order"."external_ref" is not null;--> statement-breakpoint
ALTER TABLE "demo_venue" ADD CONSTRAINT "demo_venue_intake_key_hash_unique" UNIQUE("intake_key_hash");