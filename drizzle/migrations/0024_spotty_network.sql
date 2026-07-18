CREATE TABLE "cron_run" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"job" text NOT NULL,
	"started_at" timestamp DEFAULT now() NOT NULL,
	"finished_at" timestamp,
	"items_found" integer DEFAULT 0 NOT NULL,
	"orgs_notified" integer DEFAULT 0 NOT NULL,
	"items_reminded" integer DEFAULT 0 NOT NULL,
	"failures" jsonb,
	"error" text
);
--> statement-breakpoint
CREATE INDEX "cron_run_job_startedAt_idx" ON "cron_run" USING btree ("job","started_at");