// The words on the driver screens (partner campaigns), in Hindi and English. Short and spoken-style on purpose: the
// people reading them are drivers who may never have used a page like this.

export type Lang = "hi" | "en";

const en = {
  switchTo: "हिन्दी",
  call: "Need help? Call us",
  loading: "Loading…",
  offline: "No internet. Trying again…",
  invalidTitle: "This link is not correct",
  invalidBody: "Please tap the button in your WhatsApp message again.",

  hello: "Hello",
  cardTitle: "Get your ABHA health card",
  cardSub: "It is free and takes about 5 minutes.",
  keepPhone: "Keep the phone with your Aadhaar mobile number near you. An OTP will come on it.",
  yourDetails: "Your details",
  aadhaar: "Aadhaar number",
  mobile: "Mobile number",
  change: "Change",
  aadhaarHelp: "12 digits, as on your Aadhaar card",
  mobileHelp: "10 digits",
  keepOld: "Leave empty to keep the same number",
  consent:
    "I agree to share my Aadhaar number and mobile number with Jaagruk Bharat to create or download my ABHA card on the government website.",
  needConsent: "Please tick the box first",
  start: "Confirm and run",
  starting: "Please wait…",
  aadhaarMissing: "We do not have your Aadhaar number yet. Please write it below.",
  showNumber: "Show number",
  hideNumber: "Hide number",
  checkAadhaar: "Tap the eye to check every digit before you continue.",
  waitTitle: "Please wait, your turn is coming",
  waitBody: "Keep this page open. It will start by itself.",
  startError: "Could not start. Please try again.",
  tooMany: "Please wait one minute, then try again.",
  badAadhaar: "Please write all 12 digits of your Aadhaar number",
  badMobile: "Please write your 10 digit mobile number",
  lastTry: "The last try did not finish",

  inProgressTitle: "Your card is being made",
  open: "Continue",
  doneTitle: "Your ABHA card is ready",
  openCard: "See my card",
  failedTitle: "We could not make your card",
  weWillCall: "Our team will call you. You do not need to do anything.",
  expiredTitle: "This link is old now",
  expiredBody: "Please call us and we will send a new one.",

  working: "We are working on it",
  workingBody: "Please do not close this page. This can take up to 10 minutes.",
  yourTurn: "Your turn",
  otpTitle: "Write the 6 digit OTP",
  otpAadhaar: "It has come by SMS to the mobile number linked with your Aadhaar.",
  otpMobile: "It has come by SMS to the mobile number you gave.",
  otpWhere: "Open your messages, read the code, and write it here.",
  otpWrong: "That OTP was not correct. Please check the new SMS and try again.",
  captchaTitle: "Solve this sum",
  captchaBody: "Write only the answer. Example: for 4 × 5 write 20",
  captchaWrong: "That answer was not correct. Please try the new one.",
  captchaReload: "Picture not showing? Load it again",
  pictureLoading: "Loading picture…",
  answer: "Answer",
  submit: "Submit",
  sending: "Sending…",
  sent: "Received. Please wait…",
  sendError: "That did not go through. Please try again.",
  fixTitle: "Please check your details",
  holdTitle: "Our team is checking",
  holdBody: "Please keep this page open.",
  download: "Download my ABHA card",
  saveNote: "Save this card on your phone.",
  noFile: "Our team will send your card to you.",
  retry: "Try again",
  triesLeft: "tries left",

  reasonAadhaar: "The government website did not accept this Aadhaar number. Please check it with your Aadhaar card.",
  reasonMobileFull: "This mobile number already has 6 ABHA cards. Please give another mobile number.",
  reasonMobile: "The government website did not accept this mobile number. Please check it.",
  reasonOther: "Something went wrong on the government website.",
};

const hi: typeof en = {
  switchTo: "English",
  call: "मदद चाहिए? हमें कॉल करें",
  loading: "खुल रहा है…",
  offline: "इंटरनेट नहीं है। फिर से कोशिश हो रही है…",
  invalidTitle: "यह लिंक सही नहीं है",
  invalidBody: "अपने WhatsApp संदेश का बटन दोबारा दबाएँ।",

  hello: "नमस्ते",
  cardTitle: "अपना ABHA हेल्थ कार्ड बनवाएँ",
  cardSub: "यह मुफ़्त है और लगभग 5 मिनट लगते हैं।",
  keepPhone: "आधार से जुड़ा मोबाइल अपने पास रखें। उस पर OTP आएगा।",
  yourDetails: "आपकी जानकारी",
  aadhaar: "आधार नंबर",
  mobile: "मोबाइल नंबर",
  change: "बदलें",
  aadhaarHelp: "12 अंक, जैसे आधार कार्ड पर लिखे हैं",
  mobileHelp: "10 अंक",
  keepOld: "वही नंबर रखना हो तो खाली छोड़ें",
  consent:
    "मैं सरकारी वेबसाइट पर अपना ABHA कार्ड बनाने या डाउनलोड करने के लिए अपना आधार नंबर और मोबाइल नंबर Jaagruk Bharat को देने के लिए सहमत हूँ।",
  needConsent: "पहले बॉक्स पर टिक करें",
  start: "पुष्टि करें और शुरू करें",
  starting: "रुकिए…",
  aadhaarMissing: "हमारे पास आपका आधार नंबर नहीं है। कृपया नीचे लिखें।",
  showNumber: "नंबर दिखाएँ",
  hideNumber: "नंबर छिपाएँ",
  checkAadhaar: "आगे बढ़ने से पहले आँख के निशान को दबाकर सभी अंक जाँच लें।",
  waitTitle: "थोड़ा रुकिए, आपकी बारी आने वाली है",
  waitBody: "यह पेज खुला रखें। काम अपने आप शुरू होगा।",
  startError: "शुरू नहीं हो पाया। फिर से कोशिश करें।",
  tooMany: "एक मिनट रुककर फिर से कोशिश करें।",
  badAadhaar: "आधार नंबर के पूरे 12 अंक लिखें",
  badMobile: "अपना 10 अंकों का मोबाइल नंबर लिखें",
  lastTry: "पिछली कोशिश पूरी नहीं हुई",

  inProgressTitle: "आपका कार्ड बन रहा है",
  open: "आगे बढ़ें",
  doneTitle: "आपका ABHA कार्ड तैयार है",
  openCard: "मेरा कार्ड देखें",
  failedTitle: "आपका कार्ड नहीं बन पाया",
  weWillCall: "हमारी टीम आपको कॉल करेगी। आपको कुछ करने की ज़रूरत नहीं है।",
  expiredTitle: "यह लिंक पुराना हो गया है",
  expiredBody: "हमें कॉल करें, हम नया लिंक भेजेंगे।",

  working: "काम चल रहा है",
  workingBody: "यह पेज बंद न करें। इसमें 10 मिनट तक लग सकते हैं।",
  yourTurn: "अब आपकी बारी",
  otpTitle: "6 अंकों का OTP लिखें",
  otpAadhaar: "यह आधार से जुड़े मोबाइल नंबर पर SMS से आया है।",
  otpMobile: "यह आपके दिए मोबाइल नंबर पर SMS से आया है।",
  otpWhere: "अपने संदेश (Messages) खोलें, कोड देखें और यहाँ लिखें।",
  otpWrong: "वह OTP सही नहीं था। नया SMS देखकर फिर से लिखें।",
  captchaTitle: "यह हिसाब हल करें",
  captchaBody: "सिर्फ़ जवाब लिखें। जैसे: 4 × 5 के लिए 20 लिखें",
  captchaWrong: "वह जवाब सही नहीं था। नया सवाल हल करें।",
  captchaReload: "तस्वीर नहीं दिख रही? फिर से लाएँ",
  pictureLoading: "तस्वीर आ रही है…",
  answer: "जवाब",
  submit: "भेजें",
  sending: "भेज रहे हैं…",
  sent: "मिल गया। थोड़ा रुकिए…",
  sendError: "नहीं भेजा जा सका। फिर से कोशिश करें।",
  fixTitle: "अपनी जानकारी जाँचें",
  holdTitle: "हमारी टीम देख रही है",
  holdBody: "यह पेज खुला रखें।",
  download: "मेरा ABHA कार्ड डाउनलोड करें",
  saveNote: "यह कार्ड अपने फ़ोन में सँभालकर रखें।",
  noFile: "हमारी टीम आपका कार्ड आपको भेजेगी।",
  retry: "फिर से कोशिश करें",
  triesLeft: "कोशिश बाकी",

  reasonAadhaar: "सरकारी वेबसाइट ने यह आधार नंबर नहीं माना। अपने आधार कार्ड से मिलाकर देखें।",
  reasonMobileFull: "इस मोबाइल नंबर पर पहले से 6 ABHA कार्ड हैं। कोई दूसरा मोबाइल नंबर दें।",
  reasonMobile: "सरकारी वेबसाइट ने यह मोबाइल नंबर नहीं माना। इसे जाँचें।",
  reasonOther: "सरकारी वेबसाइट पर कुछ गड़बड़ हो गई।",
};

export type DriverText = typeof en;

// The Ayushman eligibility check says some things differently. Only those are listed; the rest is shared.
const ayushmanEn = {
  cardTitle: "Check your free Ayushman treatment",
  cardSub: "It is free and takes about 5 minutes.",
  keepPhone: "Keep your phone near you. An OTP will come on your mobile number.",
  consent:
    "I agree to share my Aadhaar number, mobile number and state with Jaagruk Bharat to check my Ayushman Bharat eligibility on the government website.",
  inProgressTitle: "We are checking",
  doneTitle: "Your check is finished",
  openCard: "See my result",
  failedTitle: "We could not finish the check",
  captchaTitle: "Write the letters in the picture",
  captchaBody: "Write exactly what you see. Capital and small letters matter.",
  captchaWrong: "That was not correct. Please try the new one.",
};

const ayushmanHi: typeof ayushmanEn = {
  cardTitle: "अपना आयुष्मान मुफ़्त इलाज जाँचें",
  cardSub: "यह मुफ़्त है और लगभग 5 मिनट लगते हैं।",
  keepPhone: "अपना फ़ोन पास रखें। आपके मोबाइल नंबर पर OTP आएगा।",
  consent:
    "मैं सरकारी वेबसाइट पर आयुष्मान भारत की पात्रता जाँचने के लिए अपना आधार नंबर, मोबाइल नंबर और राज्य Jaagruk Bharat को देने के लिए सहमत हूँ।",
  inProgressTitle: "जाँच चल रही है",
  doneTitle: "आपकी जाँच पूरी हो गई",
  openCard: "मेरा नतीजा देखें",
  failedTitle: "जाँच पूरी नहीं हो पाई",
  captchaTitle: "तस्वीर में लिखे अक्षर लिखें",
  captchaBody: "जैसा दिख रहा है वैसा ही लिखें। बड़े और छोटे अक्षर का ध्यान रखें।",
  captchaWrong: "वह सही नहीं था। नया वाला लिखें।",
};

/** Words only the eligibility screens have. */
const resultEn = {
  state: "Your state",
  pickState: "Pick your state",
  badState: "Please pick your state",
  eligibleTitle: "You are eligible for Ayushman",
  eligibleBody: "The government website shows that you can get this scheme.",
  notEligibleTitle: "You are not eligible right now",
  notEligibleBody: "The government website does not show you for this scheme.",
};

const resultHi: typeof resultEn = {
  state: "आपका राज्य",
  pickState: "अपना राज्य चुनें",
  badState: "अपना राज्य चुनें",
  eligibleTitle: "आप आयुष्मान के लिए पात्र हैं",
  eligibleBody: "सरकारी वेबसाइट के अनुसार आपको इस योजना का लाभ मिल सकता है।",
  notEligibleTitle: "अभी आप पात्र नहीं हैं",
  notEligibleBody: "सरकारी वेबसाइट पर इस योजना में आपका नाम नहीं दिख रहा है।",
};

export const DRIVER_TEXT: Record<Lang, DriverText & typeof resultEn> = { en: { ...en, ...resultEn }, hi: { ...hi, ...resultHi } };
export const AYUSHMAN_TEXT: typeof DRIVER_TEXT = {
  en: { ...DRIVER_TEXT.en, ...ayushmanEn },
  hi: { ...DRIVER_TEXT.hi, ...ayushmanHi },
};

export const isEligibilityCampaign = (campaign?: string): boolean => campaign === "eicherayushman" || campaign === "eicherdirect";

/** The server's English failure reason, said in the driver's language (the ABHA fix messages in services.config). */
export function plainReason<V>(t: Record<"reasonOther" | "reasonAadhaar" | "reasonMobileFull" | "reasonMobile", V>, reason?: string): V {
  if (!reason) return t.reasonOther;
  if (/6 ABHA|maximum (number )?of/i.test(reason)) return t.reasonMobileFull;
  if (/Aadhaar number|this Aadhaar/i.test(reason)) return t.reasonAadhaar;
  if (/mobile number|this mobile/i.test(reason)) return t.reasonMobile;
  return t.reasonOther;
}
