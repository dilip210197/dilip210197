import * as RNLocalize from 'react-native-localize';
import i18n from 'i18n-js';
import moment from 'moment';
import numeral from '@elastic/numeral';

// Bypass any global mock of languageProvider in Jest setup
jest.unmock('../../js/common/language/languageProvider');

import LanguageProvider from '../../js/common/language/languageProvider';

jest.mock('react-native-localize', () => ({
  getLocales: jest.fn(),
  getCurrencies: jest.fn(),
}));

jest.mock('i18n-js', () => ({
  locale: 'en',
  fallbacks: false,
  translations: {},
  t: jest.fn(),
}));

jest.mock('moment', () => {
  const actualMoment = jest.requireActual('moment');
  return {
    ...actualMoment,
    locale: jest.fn(),
  };
});

jest.mock('@elastic/numeral', () => ({
  language: jest.fn(),
  languageData: jest.fn(),
}));

jest.mock('@elastic/numeral/languages', () => [
  { id: 'en', lang: { delimiters: {} } },
  { id: 'de', lang: { delimiters: {} } },
  { id: 'ja', lang: { delimiters: {} } },
  { id: 'ru', lang: { delimiters: {} } },
  { id: 'es', lang: { delimiters: {} } },
  { id: 'pt', lang: { delimiters: {} } },
  { id: 'zh', lang: { delimiters: {} } },
]);

describe('languageProvider', () => {
  let provider;

  beforeEach(() => {
    jest.clearAllMocks();
    RNLocalize.getLocales.mockReturnValue([{ languageTag: 'en-US', scriptCode: '' }]);
    RNLocalize.getCurrencies.mockReturnValue(['USD']);
    provider = new LanguageProvider();
  });

  describe('constructor', () => {
    it('initializes i18n locale, fallbacks, and translations', () => {
      RNLocalize.getLocales.mockReturnValue([{ languageTag: 'de-DE' }]);
      const instance = new LanguageProvider();

      expect(instance).toBeDefined();
      expect(i18n.locale).toBe('de');
      expect(i18n.fallbacks).toBe(true);
      expect(Object.keys(i18n.translations)).toEqual([
        'en',
        'es',
        'ja',
        'pt',
        'ru',
        'zh',
        'de',
        'ko',
        'zh_hant',
      ]);
    });
  });

  describe('getlanguageTag', () => {
    it('extracts base language tag from locale string', () => {
      RNLocalize.getLocales.mockReturnValue([{ languageTag: 'es-MX' }]);
      expect(provider.getlanguageTag()).toBe('es');
    });

    it('defaults to "en" when getLocales returns empty or missing languageTag', () => {
      RNLocalize.getLocales.mockReturnValue([]);
      expect(provider.getlanguageTag()).toBe('en');

      RNLocalize.getLocales.mockReturnValue([{}]);
      expect(provider.getlanguageTag()).toBe('en');
    });
  });

  describe('getCurrencyTag', () => {
    it('returns first preferred currency code from RNLocalize', () => {
      RNLocalize.getCurrencies.mockReturnValue(['EUR', 'USD']);
      expect(provider.getCurrencyTag()).toBe('EUR');
    });

    it('defaults to "USD" when getCurrencies returns empty', () => {
      RNLocalize.getCurrencies.mockReturnValue([]);
      expect(provider.getCurrencyTag()).toBe('USD');
    });
  });

  describe('getLocale', () => {
    it.each(['en', 'de', 'ja', 'ru', 'es', 'pt', 'zh', 'ko'])(
      'returns "%s" when supported',
      (lang) => {
        RNLocalize.getLocales.mockReturnValue([{ languageTag: `${lang}-XX`, scriptCode: '' }]);
        expect(provider.getLocale()).toBe(lang);
      }
    );

    it('returns "zh_hant" when language is "zh" and scriptCode is "Hant"', () => {
      RNLocalize.getLocales.mockReturnValue([{ languageTag: 'zh-TW', scriptCode: 'Hant' }]);
      expect(provider.getLocale()).toBe('zh_hant');
    });

    it('returns "zh" when language is "zh" and scriptCode is not "Hant"', () => {
      RNLocalize.getLocales.mockReturnValue([{ languageTag: 'zh-CN', scriptCode: 'Hans' }]);
      expect(provider.getLocale()).toBe('zh');
    });

    it('falls back to "en" for unsupported languages', () => {
      RNLocalize.getLocales.mockReturnValue([{ languageTag: 'fr-FR' }]);
      expect(provider.getLocale()).toBe('en');
    });
  });

  describe('getPPSupportedLocale', () => {
    it.each(['en', 'de', 'ja', 'ru', 'es', 'pt', 'zh', 'ko'])(
      'returns "%s" when supported',
      (lang) => {
        RNLocalize.getLocales.mockReturnValue([{ languageTag: `${lang}-XX` }]);
        expect(provider.getPPSupportedLocale()).toBe(lang);
      }
    );

    it('defaults to "en" for unsupported languages', () => {
      RNLocalize.getLocales.mockReturnValue([{ languageTag: 'it-IT' }]);
      expect(provider.getPPSupportedLocale()).toBe('en');
    });
  });

  describe('getContactIssuerSupportedLocale', () => {
    it.each(['en', 'de', 'ja', 'ru', 'es', 'pt', 'zh'])(
      'returns "%s" when supported',
      (lang) => {
        RNLocalize.getLocales.mockReturnValue([{ languageTag: `${lang}-XX` }]);
        expect(provider.getContactIssuerSupportedLocale()).toBe(lang);
      }
    );

    it('defaults to "en" for unsupported languages like "ko" or "fr"', () => {
      RNLocalize.getLocales.mockReturnValue([{ languageTag: 'ko-KR' }]);
      expect(provider.getContactIssuerSupportedLocale()).toBe('en');
    });
  });

  describe('getNumeralLocale', () => {
    it.each(['en', 'de', 'ja', 'ru', 'es', 'pt', 'zh'])(
      'returns "%s" when supported',
      (lang) => {
        RNLocalize.getLocales.mockReturnValue([{ languageTag: `${lang}-XX` }]);
        expect(provider.getNumeralLocale()).toBe(lang);
      }
    );

    it('defaults to "en" for unsupported languages', () => {
      RNLocalize.getLocales.mockReturnValue([{ languageTag: 'ko-KR' }]);
      expect(provider.getNumeralLocale()).toBe('en');
    });
  });

  describe('getMomentLocale', () => {
    it.each(['en', 'de', 'ja', 'ru', 'es', 'pt', 'ko'])(
      'returns "%s" directly when matched',
      (lang) => {
        RNLocalize.getLocales.mockReturnValue([{ languageTag: `${lang}-XX` }]);
        expect(provider.getMomentLocale()).toBe(lang);
      }
    );

    it('returns "zh-cn" when language is "zh" without Hant script', () => {
      RNLocalize.getLocales.mockReturnValue([{ languageTag: 'zh-CN', scriptCode: 'Hans' }]);
      expect(provider.getMomentLocale()).toBe('zh-cn');
    });

    it('returns "zh-tw" when language is "zh" with Hant script', () => {
      RNLocalize.getLocales.mockReturnValue([{ languageTag: 'zh-TW', scriptCode: 'Hant' }]);
      expect(provider.getMomentLocale()).toBe('zh-tw');
    });

    it('defaults to "en" for unsupported languages', () => {
      RNLocalize.getLocales.mockReturnValue([{ languageTag: 'ar-SA' }]);
      expect(provider.getMomentLocale()).toBe('en');
    });
  });

  describe('getSupportedLocale', () => {
    it.each([
      ['en', 'en-us'],
      ['zh', 'zh-cn'],
      ['de', 'de-de'],
      ['ja', 'ja-jp'],
      ['ru', 'ru-ru'],
      ['es', 'es-xl'],
      ['pt', 'pt-br'],
      ['fr', 'en-us'],
    ])('maps "%s" to "%s"', (inputLang, expected) => {
      RNLocalize.getLocales.mockReturnValue([{ languageTag: `${inputLang}-XX` }]);
      expect(provider.getSupportedLocale()).toBe(expected);
    });
  });

  describe('getCarRentalSupportedLocale', () => {
    it.each([
      ['en', 'en_GB'],
      ['de', 'de_DE'],
      ['fr', 'fr_FR'],
      ['nl', 'nl_NL'],
      ['es', 'es_ES'],
      ['ja', 'en_GB'],
    ])('maps "%s" to "%s"', (inputLang, expected) => {
      RNLocalize.getLocales.mockReturnValue([{ languageTag: `${inputLang}-XX` }]);
      expect(provider.getCarRentalSupportedLocale()).toBe(expected);
    });
  });

  describe('getText', () => {
    it('returns translated value using lowercase key and params', () => {
      i18n.t.mockReturnValue('Hello World');
      const result = provider.getText('GREETING_KEY', { name: 'User' });

      expect(i18n.t).toHaveBeenCalledWith('greeting_key', { name: 'User' });
      expect(result).toBe('Hello World');
    });

    it('returns original key if translation is empty, undefined, or null', () => {
      i18n.t.mockReturnValueOnce('');
      expect(provider.getText('EMPTY_KEY')).toBe('EMPTY_KEY');

      i18n.t.mockReturnValueOnce(undefined);
      expect(provider.getText('UNDEF_KEY')).toBe('UNDEF_KEY');

      i18n.t.mockReturnValueOnce(null);
      expect(provider.getText('NULL_KEY')).toBe('NULL_KEY');
    });

    it('returns original key if i18n.t throws an error', () => {
      i18n.t.mockImplementation(() => {
        throw new Error('Translation error');
      });
      expect(provider.getText('ERROR_KEY')).toBe('ERROR_KEY');
    });
  });

  describe('initForTimeAndNumeralSupport', () => {
    it('configures moment and numeral for currentLocale on happy path', () => {
      RNLocalize.getLocales.mockReturnValue([{ languageTag: 'de' }]);
      provider.initForTimeAndNumeralSupport();

      expect(moment.locale).toHaveBeenCalledWith('de');
      expect(numeral.language).toHaveBeenCalledWith('de', { delimiters: {} });
      expect(numeral.language).toHaveBeenCalledWith('de');
      expect(numeral.languageData).toHaveBeenCalledWith('de');
    });

    it('falls back to getNumeralLocale() when primary numeral setup throws', () => {
      RNLocalize.getLocales.mockReturnValue([{ languageTag: 'de-DE' }]);
      numeral.language.mockImplementationOnce(() => {
        throw new Error('Primary locale not found');
      });

      provider.initForTimeAndNumeralSupport();

      expect(numeral.language).toHaveBeenCalledWith('de', { delimiters: {} });
      expect(numeral.language).toHaveBeenCalledWith('de');
      expect(numeral.languageData).toHaveBeenCalledWith('de');
    });

    it('falls back to "en" when both primary and secondary numeral setups throw', () => {
      RNLocalize.getLocales.mockReturnValue([{ languageTag: 'de-DE' }]);
      numeral.language
        .mockImplementationOnce(() => {
          throw new Error('Primary failed');
        })
        .mockImplementationOnce(() => {
          throw new Error('Fallback failed');
        });

      provider.initForTimeAndNumeralSupport();

      expect(numeral.language).toHaveBeenLastCalledWith('en');
    });
  });
});
