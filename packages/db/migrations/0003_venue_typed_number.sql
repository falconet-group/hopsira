CREATE TABLE "demo_guest_session" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"order_id" uuid NOT NULL,
	"verified" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "demo_venue" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"staff_token_hash" text NOT NULL,
	"typed_number_policy" text DEFAULT 'with_code' NOT NULL,
	"locale" text DEFAULT 'tr' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "demo_venue_slug_unique" UNIQUE("slug"),
	CONSTRAINT "demo_venue_staff_token_hash_unique" UNIQUE("staff_token_hash")
);
--> statement-breakpoint
ALTER TABLE "demo_order" ADD COLUMN "venue_id" uuid;--> statement-breakpoint
ALTER TABLE "demo_order" ADD COLUMN "business_day" text;--> statement-breakpoint
ALTER TABLE "demo_order" ADD COLUMN "check_code" text;--> statement-breakpoint
ALTER TABLE "demo_order" ADD COLUMN "number_source" text;--> statement-breakpoint
ALTER TABLE "demo_guest_session" ADD CONSTRAINT "demo_guest_session_order_id_demo_order_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."demo_order"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "demo_guest_session_order_idx" ON "demo_guest_session" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "demo_venue_expires_idx" ON "demo_venue" USING btree ("expires_at");--> statement-breakpoint
ALTER TABLE "demo_order" ADD CONSTRAINT "demo_order_venue_id_demo_venue_id_fk" FOREIGN KEY ("venue_id") REFERENCES "public"."demo_venue"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "demo_order_open_number" ON "demo_order" USING btree ("venue_id","business_day","number") WHERE "demo_order"."venue_id" is not null and "demo_order"."status" in ('waiting', 'preparing', 'ready');