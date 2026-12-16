CREATE TABLE "game_match" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"room_id" text NOT NULL,
	"game_key" text NOT NULL,
	"kind" text NOT NULL,
	"restaurant_id" text NOT NULL,
	"branch_id" text NOT NULL,
	"player0_ref" text NOT NULL,
	"player1_ref" text NOT NULL,
	"winner" integer,
	"reason" text NOT NULL,
	"round" integer NOT NULL,
	"moves" integer NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"ended_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "game_score" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"game_key" text NOT NULL,
	"variant" text DEFAULT '' NOT NULL,
	"restaurant_id" text NOT NULL,
	"branch_id" text NOT NULL,
	"player_ref" text NOT NULL,
	"score" integer NOT NULL,
	"duration_ms" integer NOT NULL,
	"verified" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "game_match_branch_idx" ON "game_match" USING btree ("branch_id","game_key","ended_at");--> statement-breakpoint
CREATE INDEX "game_match_ended_idx" ON "game_match" USING btree ("ended_at");--> statement-breakpoint
CREATE INDEX "game_score_branch_idx" ON "game_score" USING btree ("branch_id","game_key","created_at");--> statement-breakpoint
CREATE INDEX "game_score_created_idx" ON "game_score" USING btree ("created_at");