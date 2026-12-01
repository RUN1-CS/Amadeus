-- SPDX-License-Identifier: GPL-3.0-or-later
-- Copyright (C) 2026 RUN1-CS

DELETE FROM ai_model_access WHERE model_type = 'comfyui';

ALTER TABLE ai_model_access
    DROP CONSTRAINT IF EXISTS ai_model_access_model_type_check;

ALTER TABLE ai_model_access
    ADD CONSTRAINT ai_model_access_model_type_check CHECK (model_type = 'ollama');
