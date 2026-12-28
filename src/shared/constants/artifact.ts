export const MAX_ARTIFACT_BYTES = 2 * 1024 * 1024;
export const SUPPORTED_EXTENSIONS = [".jsx", ".tsx"] as const;
export const UTF8_BOM = "\uFEFF";

export const STAGE_DIR_NAME = "stage";
export const STAGE_USER_DIR_NAME = "user";
export const STAGE_ENTRY_FILE = "main.tsx";
export const STAGE_PRELUDE_FILE = "_oa_prelude.ts";
export const STAGE_ARTIFACT_BASENAME = "artifact";
export const DEFAULT_EXPORT_EXTENSION = ".html";
export const RUNTIME_MOUNT_ROOT_ID = "root";
export const RUNTIME_CHROME_HOST_ID = "open-artifact-chrome";
export const STAGED_ARTIFACT_RELATIVE_PREFIX = `./${STAGE_USER_DIR_NAME}/${STAGE_ARTIFACT_BASENAME}`;
