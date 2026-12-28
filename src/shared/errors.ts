import { CLI_EXIT_CODES } from "./constants/cli";

export type AppErrorCode =
  | "UNEXPECTED"
  | "INVALID_USAGE"
  | "FILE_NOT_FOUND"
  | "UNSUPPORTED_FILE"
  | "FILE_TOO_LARGE"
  | "BUILD_FAILED"
  | "CONSENT_REFUSED"
  | "INSTALL_FAILED"
  | "HOST_REJECTED"
  | "UNAUTHORIZED";

export interface AppFailure {
  readonly code: AppErrorCode;
  readonly message: string;
  readonly details?: readonly string[];
  readonly missingPackages?: readonly string[];
}

export function createFailure(
  code: AppErrorCode,
  message: string,
  extra?: { readonly details?: readonly string[]; readonly missingPackages?: readonly string[] },
): AppFailure {
  return {
    code,
    message,
    ...(extra?.details ? { details: extra.details } : {}),
    ...(extra?.missingPackages ? { missingPackages: extra.missingPackages } : {}),
  };
}

export function exitCodeForFailure(code: AppErrorCode): number {
  switch (code) {
    case "INVALID_USAGE":
      return CLI_EXIT_CODES.USAGE;
    case "FILE_NOT_FOUND":
    case "UNSUPPORTED_FILE":
    case "FILE_TOO_LARGE":
      return CLI_EXIT_CODES.FILE_ERROR;
    case "BUILD_FAILED":
      return CLI_EXIT_CODES.BUILD_FAILED;
    case "CONSENT_REFUSED":
      return CLI_EXIT_CODES.CONSENT_REFUSED;
    case "INSTALL_FAILED":
      return CLI_EXIT_CODES.INSTALL_FAILED;
    default:
      return CLI_EXIT_CODES.UNEXPECTED;
  }
}
