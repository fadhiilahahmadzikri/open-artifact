import type { DoctorInspector, DoctorReport } from "../ports/ports";

export interface DoctorDeps {
  readonly inspector: DoctorInspector;
}

export class DoctorUseCase {
  private readonly deps: DoctorDeps;

  constructor(deps: DoctorDeps) {
    this.deps = deps;
  }

  async execute(): Promise<DoctorReport> {
    return this.deps.inspector.inspect();
  }
}
