import { Logger } from "@/core/logger";
import { getCurrentContext } from "@/be/utils/context";

export const logger = new Logger({
    getContextLogger: getCurrentContext()?.getAttribute("logger")
});