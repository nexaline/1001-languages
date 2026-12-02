// Languages the app offers. Each name is written in the language itself.
// Indian languages are intentionally not included; Urdu (Pakistan) is.
// rtl: written right-to-left. slang: label for the colloquial mode in that language.
export const LANGUAGES = [
  { code: 'fa', name: 'فارسی', en: 'Persian', fa: 'فارسی', flag: '🇮🇷', rtl: true, slang: 'تهرونی · کوچه‌بازاری' },
  { code: 'en', name: 'English', en: 'English', fa: 'انگلیسی', flag: '🇬🇧', slang: 'Slang' },
  { code: 'ar', name: 'العربية', en: 'Arabic', fa: 'عربی', flag: '🇸🇦', rtl: true, slang: 'العامية' },
  { code: 'fr', name: 'Français', en: 'French', fa: 'فرانسوی', flag: '🇫🇷', slang: 'Argot' },
  { code: 'es', name: 'Español', en: 'Spanish', fa: 'اسپانیایی', flag: '🇪🇸', slang: 'Coloquial' },
  { code: 'de', name: 'Deutsch', en: 'German', fa: 'آلمانی', flag: '🇩🇪', slang: 'Umgangssprache' },
  { code: 'it', name: 'Italiano', en: 'Italian', fa: 'ایتالیایی', flag: '🇮🇹', slang: 'Gergo' },
  { code: 'pt', name: 'Português', en: 'Portuguese', fa: 'پرتغالی', flag: '🇵🇹', slang: 'Gíria' },
  { code: 'pt-BR', name: 'Português (Brasil)', en: 'Portuguese (Brazil)', fa: 'پرتغالیِ برزیل', flag: '🇧🇷', slang: 'Gíria' },
  { code: 'ru', name: 'Русский', en: 'Russian', fa: 'روسی', flag: '🇷🇺', slang: 'Разговорный' },
  { code: 'tr', name: 'Türkçe', en: 'Turkish', fa: 'ترکی استانبولی', flag: '🇹🇷', slang: 'Sokak dili' },
  { code: 'az', name: 'Azərbaycanca', en: 'Azerbaijani', fa: 'آذربایجانی', flag: '🇦🇿', slang: 'Danışıq dili' },
  { code: 'zh', name: '中文 (简体)', en: 'Chinese (Simplified)', fa: 'چینی ساده', flag: '🇨🇳', slang: '口语' },
  { code: 'zh-TW', name: '中文 (繁體)', en: 'Chinese (Traditional)', fa: 'چینی سنتی', flag: '🇹🇼', slang: '口語' },
  { code: 'yue', name: '粵語', en: 'Cantonese', fa: 'کانتونی', flag: '🇭🇰', slang: '口語' },
  { code: 'ja', name: '日本語', en: 'Japanese', fa: 'ژاپنی', flag: '🇯🇵', slang: '話し言葉' },
  { code: 'ko', name: '한국어', en: 'Korean', fa: 'کره‌ای', flag: '🇰🇷', slang: '구어체' },
  { code: 'ur', name: 'اردو', en: 'Urdu', fa: 'اردو', flag: '🇵🇰', rtl: true, slang: 'بول چال' },
  { code: 'ps', name: 'پښتو', en: 'Pashto', fa: 'پشتو', flag: '🇦🇫', rtl: true, slang: 'Colloquial' },
  { code: 'ku', name: 'کوردی / Kurdî', en: 'Kurdish', fa: 'کردی', flag: '🌐', rtl: true, slang: 'Colloquial' },
  { code: 'tg', name: 'Тоҷикӣ', en: 'Tajik', fa: 'تاجیکی', flag: '🇹🇯', slang: 'Colloquial' },
  { code: 'he', name: 'עברית', en: 'Hebrew', fa: 'عبری', flag: '🇮🇱', rtl: true, slang: 'סלנג' },
  { code: 'hy', name: 'Հայերեն', en: 'Armenian', fa: 'ارمنی', flag: '🇦🇲', slang: 'Colloquial' },
  { code: 'ka', name: 'ქართული', en: 'Georgian', fa: 'گرجی', flag: '🇬🇪', slang: 'Colloquial' },
  { code: 'uz', name: 'Oʻzbekcha', en: 'Uzbek', fa: 'ازبکی', flag: '🇺🇿', slang: 'Colloquial' },
  { code: 'kk', name: 'Қазақша', en: 'Kazakh', fa: 'قزاقی', flag: '🇰🇿', slang: 'Colloquial' },
  { code: 'tk', name: 'Türkmençe', en: 'Turkmen', fa: 'ترکمنی', flag: '🇹🇲', slang: 'Colloquial' },
  { code: 'pl', name: 'Polski', en: 'Polish', fa: 'لهستانی', flag: '🇵🇱', slang: 'Potocznie' },
  { code: 'uk', name: 'Українська', en: 'Ukrainian', fa: 'اوکراینی', flag: '🇺🇦', slang: 'Розмовна' },
  { code: 'nl', name: 'Nederlands', en: 'Dutch', fa: 'هلندی', flag: '🇳🇱', slang: 'Spreektaal' },
  { code: 'sv', name: 'Svenska', en: 'Swedish', fa: 'سوئدی', flag: '🇸🇪', slang: 'Slang' },
  { code: 'no', name: 'Norsk', en: 'Norwegian', fa: 'نروژی', flag: '🇳🇴', slang: 'Slang' },
  { code: 'da', name: 'Dansk', en: 'Danish', fa: 'دانمارکی', flag: '🇩🇰', slang: 'Slang' },
  { code: 'fi', name: 'Suomi', en: 'Finnish', fa: 'فنلاندی', flag: '🇫🇮', slang: 'Puhekieli' },
  { code: 'is', name: 'Íslenska', en: 'Icelandic', fa: 'ایسلندی', flag: '🇮🇸', slang: 'Talmál' },
  { code: 'el', name: 'Ελληνικά', en: 'Greek', fa: 'یونانی', flag: '🇬🇷', slang: 'Καθομιλουμένη' },
  { code: 'cs', name: 'Čeština', en: 'Czech', fa: 'چکی', flag: '🇨🇿', slang: 'Hovorová' },
  { code: 'sk', name: 'Slovenčina', en: 'Slovak', fa: 'اسلواکی', flag: '🇸🇰', slang: 'Hovorová' },
  { code: 'hu', name: 'Magyar', en: 'Hungarian', fa: 'مجاری', flag: '🇭🇺', slang: 'Szleng' },
  { code: 'ro', name: 'Română', en: 'Romanian', fa: 'رومانیایی', flag: '🇷🇴', slang: 'Argou' },
  { code: 'bg', name: 'Български', en: 'Bulgarian', fa: 'بلغاری', flag: '🇧🇬', slang: 'Разговорен' },
  { code: 'sr', name: 'Српски', en: 'Serbian', fa: 'صربی', flag: '🇷🇸', slang: 'Сленг' },
  { code: 'hr', name: 'Hrvatski', en: 'Croatian', fa: 'کرواتی', flag: '🇭🇷', slang: 'Sleng' },
  { code: 'bs', name: 'Bosanski', en: 'Bosnian', fa: 'بوسنیایی', flag: '🇧🇦', slang: 'Sleng' },
  { code: 'sl', name: 'Slovenščina', en: 'Slovenian', fa: 'اسلوونیایی', flag: '🇸🇮', slang: 'Sleng' },
  { code: 'mk', name: 'Македонски', en: 'Macedonian', fa: 'مقدونی', flag: '🇲🇰', slang: 'Сленг' },
  { code: 'sq', name: 'Shqip', en: 'Albanian', fa: 'آلبانیایی', flag: '🇦🇱', slang: 'Zhargon' },
  { code: 'lt', name: 'Lietuvių', en: 'Lithuanian', fa: 'لیتوانیایی', flag: '🇱🇹', slang: 'Šnekamoji' },
  { code: 'lv', name: 'Latviešu', en: 'Latvian', fa: 'لتونیایی', flag: '🇱🇻', slang: 'Sarunvaloda' },
  { code: 'et', name: 'Eesti', en: 'Estonian', fa: 'استونیایی', flag: '🇪🇪', slang: 'Släng' },
  { code: 'ca', name: 'Català', en: 'Catalan', fa: 'کاتالان', flag: '🌐', slang: 'Col·loquial' },
  { code: 'eu', name: 'Euskara', en: 'Basque', fa: 'باسکی', flag: '🌐', slang: 'Colloquial' },
  { code: 'gl', name: 'Galego', en: 'Galician', fa: 'گالیسیایی', flag: '🌐', slang: 'Coloquial' },
  { code: 'ga', name: 'Gaeilge', en: 'Irish', fa: 'ایرلندی', flag: '🇮🇪', slang: 'Colloquial' },
  { code: 'cy', name: 'Cymraeg', en: 'Welsh', fa: 'ولزی', flag: '🌐', slang: 'Colloquial' },
  { code: 'la', name: 'Latina', en: 'Latin', fa: 'لاتین', flag: '🌐', slang: 'Colloquial' },
  { code: 'eo', name: 'Esperanto', en: 'Esperanto', fa: 'اسپرانتو', flag: '🌐', slang: 'Colloquial' },
  { code: 'id', name: 'Bahasa Indonesia', en: 'Indonesian', fa: 'اندونزیایی', flag: '🇮🇩', slang: 'Bahasa gaul' },
  { code: 'ms', name: 'Bahasa Melayu', en: 'Malay', fa: 'مالایی', flag: '🇲🇾', slang: 'Bahasa pasar' },
  { code: 'tl', name: 'Filipino', en: 'Filipino', fa: 'فیلیپینی', flag: '🇵🇭', slang: 'Balbal' },
  { code: 'vi', name: 'Tiếng Việt', en: 'Vietnamese', fa: 'ویتنامی', flag: '🇻🇳', slang: 'Tiếng lóng' },
  { code: 'th', name: 'ไทย', en: 'Thai', fa: 'تایلندی', flag: '🇹🇭', slang: 'ภาษาพูด' },
  { code: 'km', name: 'ខ្មែរ', en: 'Khmer', fa: 'خمری', flag: '🇰🇭', slang: 'Colloquial' },
  { code: 'lo', name: 'ລາວ', en: 'Lao', fa: 'لائوسی', flag: '🇱🇦', slang: 'Colloquial' },
  { code: 'my', name: 'မြန်မာ', en: 'Burmese', fa: 'برمه‌ای', flag: '🇲🇲', slang: 'Colloquial' },
  { code: 'mn', name: 'Монгол', en: 'Mongolian', fa: 'مغولی', flag: '🇲🇳', slang: 'Colloquial' },
  { code: 'ne', name: 'नेपाली', en: 'Nepali', fa: 'نپالی', flag: '🇳🇵', slang: 'Colloquial' },
  { code: 'sw', name: 'Kiswahili', en: 'Swahili', fa: 'سواحیلی', flag: '🇰🇪', slang: 'Sheng' },
  { code: 'am', name: 'አማርኛ', en: 'Amharic', fa: 'امهری', flag: '🇪🇹', slang: 'Colloquial' },
  { code: 'so', name: 'Soomaali', en: 'Somali', fa: 'سومالیایی', flag: '🇸🇴', slang: 'Colloquial' },
  { code: 'ha', name: 'Hausa', en: 'Hausa', fa: 'هوسا', flag: '🇳🇬', slang: 'Colloquial' },
  { code: 'yo', name: 'Yorùbá', en: 'Yoruba', fa: 'یوروبا', flag: '🇳🇬', slang: 'Colloquial' },
  { code: 'zu', name: 'isiZulu', en: 'Zulu', fa: 'زولو', flag: '🇿🇦', slang: 'Colloquial' },
  { code: 'af', name: 'Afrikaans', en: 'Afrikaans', fa: 'آفریکانس', flag: '🇿🇦', slang: 'Omgangstaal' },
];

export const AUTO = { code: 'auto', name: 'Auto', en: 'Detect automatically', fa: 'تشخیص خودکار', flag: '🔎' };

export function lang(code) {
  if (code === 'auto') return AUTO;
  return LANGUAGES.find((l) => l.code === code) || { code, name: code, en: code, fa: code, flag: '🌐' };
}

export function isRtl(code) {
  return !!lang(code).rtl;
}

// Piper voice language prefix for a language code (e.g. 'fa' -> 'fa_').
export function piperPrefix(code) {
  const map = { 'pt-BR': 'pt_BR', pt: 'pt_PT', zh: 'zh_', 'zh-TW': 'zh_', yue: 'zh_', no: 'no_', en: 'en_' };
  return map[code] || `${code}_`;
}
