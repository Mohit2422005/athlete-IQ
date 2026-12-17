import { LanguageCode } from '../../types/athlete';
import { EN_STRINGS, CoachingStrings } from './en';
import { TA_STRINGS } from './ta';
import { HI_STRINGS } from './hi';

export const I18N_MAP: Record<LanguageCode, CoachingStrings> = {
  en: EN_STRINGS,
  ta: TA_STRINGS,
  hi: HI_STRINGS,
};
