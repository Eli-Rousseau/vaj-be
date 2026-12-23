import { logger } from "@/core/logger";
import { AbstractVAJAuth, AbstractVAJClient } from "@/core/sdks/vaj";
import { getGlobalVariable } from "@/fe/variables.mjs";

const LOGGER = logger.get();

export class VAJAuth extends AbstractVAJAuth {

  protected getVariable(key: string): string {
      const variable = getGlobalVariable(key);
      if (!variable) throw Error(`Missing required variable: ${key}`);
      return variable;
  }
}

export class VAJClient extends AbstractVAJClient<VAJAuth> {

  protected getVariable(key: string): string {
      const variable = getGlobalVariable(key);
      if (!variable) throw Error(`Missing required variable: ${key}`);
      return variable;
  }
}