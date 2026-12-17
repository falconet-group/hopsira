CREATE TABLE "loyalty_card" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" text NOT NULL,
	"program_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_used_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "loyalty_card_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "loyalty_program" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" text NOT NULL,
	"stamps_required" integer NOT NULL,
	"reward_text" jsonb,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "loyalty_program_restaurant_id_unique" UNIQUE("restaurant_id")
);
--> statement-breakpoint
CREATE TABLE "order_card_link" (
	"order_id" uuid PRIMARY KEY NOT NULL,
	"card_id" uuid NOT NULL,
	"method" text DEFAULT 'guest_claim' NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stamp_entry" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" text NOT NULL,
	"card_id" uuid NOT NULL,
	"order_id" uuid,
	"kind" text NOT NULL,
	"delta" integer NOT NULL,
	"idempotency_key" text NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "stamp_entry_idempotency_key_unique" UNIQUE("idempotency_key")
);
--> statement-breakpoint
ALTER TABLE "loyalty_card" ADD CONSTRAINT "loyalty_card_program_id_loyalty_program_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."loyalty_program"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_card_link" ADD CONSTRAINT "order_card_link_card_id_loyalty_card_id_fk" FOREIGN KEY ("card_id") REFERENCES "public"."loyalty_card"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stamp_entry" ADD CONSTRAINT "stamp_entry_card_id_loyalty_card_id_fk" FOREIGN KEY ("card_id") REFERENCES "public"."loyalty_card"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "loyalty_card_last_used_idx" ON "loyalty_card" USING btree ("last_used_at");--> statement-breakpoint
CREATE UNIQUE INDEX "stamp_entry_one_earn_per_order" ON "stamp_entry" USING btree ("order_id") WHERE "stamp_entry"."kind" = 'earn';--> statement-breakpoint
CREATE INDEX "stamp_entry_card_idx" ON "stamp_entry" USING btree ("card_id","at");