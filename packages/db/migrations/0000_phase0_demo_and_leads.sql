CREATE TABLE "demo_order" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" integer NOT NULL,
	"status" text DEFAULT 'waiting' NOT NULL,
	"seq" integer DEFAULT 0 NOT NULL,
	"guest_token_hash" text NOT NULL,
	"staff_token_hash" text NOT NULL,
	"eta_seconds" integer NOT NULL,
	"locale" text DEFAULT 'tr' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ready_at" timestamp with time zone,
	"scheduled_ready_at" timestamp with time zone,
	"acknowledged_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "demo_order_guest_token_hash_unique" UNIQUE("guest_token_hash"),
	CONSTRAINT "demo_order_staff_token_hash_unique" UNIQUE("staff_token_hash")
);
--> statement-breakpoint
CREATE TABLE "demo_order_event" (
	"order_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"type" text NOT NULL,
	"data" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "demo_order_event_order_id_seq_pk" PRIMARY KEY("order_id","seq")
);
--> statement-breakpoint
CREATE TABLE "lead" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"venue_name" text NOT NULL,
	"phone" text,
	"email" text,
	"city" text NOT NULL,
	"message" text,
	"consent_at" timestamp with time zone NOT NULL,
	"consent_text_version" text NOT NULL,
	"locale" text NOT NULL,
	"source" text DEFAULT 'landing' NOT NULL,
	"converted" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "demo_order_event" ADD CONSTRAINT "demo_order_event_order_id_demo_order_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."demo_order"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "demo_order_expires_idx" ON "demo_order" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "demo_order_scheduled_idx" ON "demo_order" USING btree ("scheduled_ready_at");--> statement-breakpoint
CREATE INDEX "lead_created_idx" ON "lead" USING btree ("created_at");