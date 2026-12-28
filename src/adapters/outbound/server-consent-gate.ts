import type {
  BrowserLauncher,
  ConsentGate,
  ConsentPromptHost,
} from "../../application/ports/ports";
import type { Artifact } from "../../domain/artifact/artifact";
import type { ConsentDecision, PackageCandidate } from "../../domain/dependency/dependency";
import { CONSENT_WAIT_TIMEOUT_MS, CONTROL_ROUTES } from "../../shared/constants/http";

export class ServerConsentGate implements ConsentGate {
  private readonly host: ConsentPromptHost;
  private readonly browserLauncher: BrowserLauncher;

  constructor(host: ConsentPromptHost, browserLauncher: BrowserLauncher) {
    this.host = host;
    this.browserLauncher = browserLauncher;
  }

  async ask(artifact: Artifact, candidates: readonly PackageCandidate[]): Promise<ConsentDecision> {
    await this.host.start();
    const prompt = this.host.createConsentPrompt(artifact, candidates);
    const consentUrl = this.host.getControlUrl(
      `${CONTROL_ROUTES.CONSENT}?requestId=${encodeURIComponent(prompt.requestId)}`,
    );
    await this.browserLauncher.open(consentUrl, "tab");

    const timer = setTimeout(() => {
      prompt.resolve("denied");
    }, CONSENT_WAIT_TIMEOUT_MS);

    try {
      return await prompt.decisionPromise;
    } finally {
      clearTimeout(timer);
    }
  }
}
