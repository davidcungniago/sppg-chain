BEGIN;
CREATE OR REPLACE VIEW procurement_projection AS SELECT DISTINCT ON(payload->>0) payload->>0 AS id,payload,block_number,transaction_hash FROM blockchain_events WHERE event_name='ProcurementRecorded' ORDER BY payload->>0,block_number DESC,log_index DESC;
CREATE OR REPLACE VIEW distribution_projection AS SELECT DISTINCT ON(payload->>0) payload->>0 AS id,payload,block_number,transaction_hash FROM blockchain_events WHERE event_name='DistributionRecorded' ORDER BY payload->>0,block_number DESC,log_index DESC;
CREATE OR REPLACE VIEW role_assignments AS SELECT DISTINCT ON(payload->>0) payload->>0 AS account,payload->>1 AS institution,payload->>2 AS resource_scope,payload->>3 AS role_bits,payload->>4 AS active,payload->>5 AS epoch,block_number,transaction_hash FROM blockchain_events WHERE event_name='AccountChanged' ORDER BY payload->>0,block_number DESC,log_index DESC;
CREATE OR REPLACE VIEW registration_requests AS SELECT payload->>0 AS request_id,payload,block_number,transaction_hash FROM blockchain_events WHERE event_name='Requested';
CREATE OR REPLACE VIEW school_confirmations AS SELECT payload->>0 AS distribution_id,payload,block_number,transaction_hash FROM blockchain_events WHERE event_name='ReceiptSubmitted';
CREATE OR REPLACE VIEW payment_history AS SELECT event_name,payload,block_number,transaction_hash FROM blockchain_events WHERE event_name IN ('PaymentAuthorized','PaymentSettled','AuthorizationVoided');
INSERT INTO schema_migrations VALUES(3) ON CONFLICT DO NOTHING;
COMMIT;
