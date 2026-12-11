-- CreateTable
CREATE TABLE "incidents" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "message_id" VARCHAR(100) NOT NULL,
    "sender_phone" VARCHAR(30) NOT NULL,
    "customer_name" VARCHAR(150) NOT NULL,
    "message_text" TEXT NOT NULL,
    "received_at" TIMESTAMPTZ NOT NULL,
    "category" VARCHAR(50) NOT NULL,
    "sentiment" VARCHAR(20) NOT NULL,
    "urgency" VARCHAR(20) NOT NULL,
    "summary" TEXT NOT NULL,
    "is_manual_override" BOOLEAN NOT NULL DEFAULT false,
    "notion_sync_status" VARCHAR(20) NOT NULL DEFAULT 'SKIPPED',
    "whatsapp_sync_status" VARCHAR(20) NOT NULL DEFAULT 'SKIPPED',
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "last_error" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "incidents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "incidents_message_id_key" ON "incidents"("message_id");

-- CreateIndex
CREATE INDEX "incidents_urgency_idx" ON "incidents"("urgency");

-- CreateIndex
CREATE INDEX "incidents_created_at_idx" ON "incidents"("created_at" DESC);

