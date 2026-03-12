import tarotRoutes from "./tarot.routes.js";

export default tarotRoutes;
export { TarotController } from "./tarot.controller.js";
export { TarotService } from "./tarot.service.js";
export type {
  ITarotCard,
  ITarotReading,
  IFreeDraw,
  ICardReading,
} from "./schema/tarot-card.interface.js";
