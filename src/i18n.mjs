// @ts-check

/** @typedef {'en' | 'am' | 'om'} Locale */

export const LOCALES = /** @type {const} */ (["en", "am", "om"]);

/** @type {Record<Locale, string>} */
export const LOCALE_LABELS = {
  en: "English",
  am: "አማርኛ",
  om: "Afaan Oromoo",
};

/** @type {Record<Locale, Record<string, string>>} */
export const COPY = {
  en: {
    tagline: "Eyes-free guided breathing",
    homeTitle: "A tide you can follow without looking.",
    lede: "Spoken cues in English, Amharic, and Afaan Oromo. The pace can start near your own rhythm, then ease toward six breaths a minute.",
    waitingTide: "The tide is waiting.",
    disclaimer:
      "NefasTide is a non-medical wellness tool for mindful breathing, for adults 18 and older. It is not for diagnosis or treatment.",
    wellbeingBanner:
      "Everyday wellbeing experience only. Not cleared for medical diagnosis, treatment, or clinical decision-making.",
    dOptIn: "The camera stays off until you agree. Esc turns it off at once.",
    dFrames: "Frames stay on this device. They are not saved or uploaded.",
    dHistory: "No breathing or pulse history is kept. You can delete local preferences.",
    dOnline:
      "Live sensing needs internet only to validate the Presage API key and count credits. It does not run offline.",
    dTelemetry: "Usage telemetry is off. Live mode still makes Presage API calls to check the key and count credits.",
    dLocal: "Cues are written in this app and spoken on this device. No outside service writes them.",
    optIn: "I agree to turn the camera on for this session.",
    liveAction: "Live companion",
    timerAction: "Camera-free timer",
    agreeFirst: "Agree above before the camera can open.",
    desktopOnly:
      "Live sensing runs in the desktop app. Frames stay on the device and are not saved or uploaded. Internet is only for the Presage key check and credit count. The camera-free timer works here.",
    matchBreath: "Match my breath first",
    gentleAction: "Start a gentle tide",
    pause: "Pause",
    resume: "Resume",
    stop: "Stop",
    settings: "Settings",
    speech: "Spoken coach",
    speakTide: "Speak in, hold, and out",
    sound: "Tide sound",
    apiKey: "Presage API key",
    rememberKey: "Remember the key on this device",
    camera: "Camera",
    cameraLocked: "Agree to camera use before choosing a camera.",
    breathingOnlySetting: "Breathing signals only",
    deletePrefs: "Delete local preferences",
    confirmDelete: "Confirm delete",
    close: "Close",
    keyboard: "Space starts or pauses. R toggles sample replay. M toggles the eyes-closed status voice. L changes language. Esc stops the camera.",
    guidedPace: "Guided pace",
    perMinute: "breaths each minute",
    pulse: "Pulse",
    breathing: "Breathing",
    rhythmVar: "Heart rhythm variation (HRV)",
    settling: "Settling",
    previewAlt: "Low resolution preview. Not saved.",
    previewOff: "No preview is stored.",
    language: "Language",
    captionsNote: "Captions stay on, even if this device has no voice for the language.",
    noHistory: "No breathing or pulse history is kept on this device.",
    reconnectBanner: "The Presage key check dropped. Frames are still on this device. Reconnecting.",
    sampleCue: "This is a sample of the spoken coach. It is not a camera reading.",
    sampleButton: "Hear a sample cue",
    gentleStarted: "A gentle tide is starting, then easing toward six breaths a minute.",
    rhythmStarted: "Starting from your rhythm, then easing toward six breaths a minute.",
    markPrompt: "Press Space at the top of three easy breaths.",
    breathMark: "Breath",
    uneven: "Those marks were too uneven. Try three easy breaths again.",
    calibrating: "Settling. The tide waits for a steady signal.",
    waiting: "Waiting for a steady signal.",
    paused: "Paused.",
    inhale: "In.",
    exhale: "Out.",
    hold: "Hold.",
    moveCloser: "Come a little closer.",
    moveBack: "Move back a little.",
    brighterLight: "Find a brighter light.",
    softerLight: "The light is harsh. Soften it.",
    holdStill: "Hold still while this settles.",
    ready: "You are set. Follow the tide.",
    faceCamera: "Turn your face toward the camera.",
    onePerson: "Only one person in view.",
    lowFps: "The picture is too slow. Waiting.",
    unstable: "Still settling. The tide is waiting.",
    offline: "Camera-free timer. No camera, no network.",
    reconnecting: "The key check paused. Trying again.",
    reconnected: "The key check is back.",
    stopped: "Camera off.",
    blocked: "This device cannot open a live session.",
    limited: "Live sensing is limited on this device.",
    inconclusive: "Readiness is not clear yet. The camera stays off.",
    keyRejected: "That key was not accepted. The camera stays off.",
    credits: "The key has no credits left for a live session. The timer still works.",
    configuration: "Those signals could not start. Try breathing signals only, or use the timer.",
    cameraUnavailable: "That camera did not open. Pick another in Settings, or use the timer.",
    sessionError: "The live session stopped. The timer still works.",
    sessionEnded: "The picture stayed too slow, so the live session ended. Start it again when you are ready. The timer still works.",
    prefsCleared: "Local preferences deleted.",
    tideLabel: "Breathing tide",
    breathingOnly: "Pulse signals did not start. Breathing signals only.",
    limitedContinue: "Live sensing is limited here. The camera opens only because you agreed.",
    keyPlaceholder: "Paste key",
    noCameras: "No camera was found. You can still use the timer.",
    defaultCamera: "Default camera",
    timerTitle: "Camera-free timer",
    liveTitle: "Live companion",
    countdown: "Settling",
    disclosures: "Before you begin",
    skip: "Skip to the tide",
    keyMissing: "Add a Presage API key in Settings. The camera stays off without one.",
    hintSpace: "Start, pause, or resume",
    hintMute: "Status voice",
    hintReplay: "Sample replay",
    hintLang: "Next language",
    statusCamera: "Camera",
    statusTide: "Tide",
    statusReady: "Ready",
    statusLimited: "Limited",
    statusBlocked: "Blocked",
    statusUnclear: "Unclear",
    statusOff: "Off",
    statusLocked: "Locked",
    adultNotice: "18+ adult wellness notice",
    adultConfirm: "I confirm I am 18 or older.",
    adultRequired: "Confirm you are 18 or older before the camera can open.",
    sampleReplay: "Sample Replay Mode",
    sampleReplayNote: "Recorded sample. No camera and no API key.",
    settlingLeft: "Settling, about {n} s left",
    signalRate: "Metric cadence",
    signalRateIdle: "No live signal yet",
    metricSlow: "Metric updates are slow.",
    phaseChime: "Phase chime",
    talking: "Talking",
    warmLeft: "{n}s",
    liveCamera: "Live Camera",
    centerFace: "Center face in soft light",
    breathLocked: "Breathing signal locked",
    audioPacer: "Audio pacer",
    stale: "Not fresh",
    cAdult: "Adults 18 and older only.",
    cWellness: "A non-medical wellness tool for mindful breathing. Not for diagnosis or treatment.",
    cLocal: "Camera frames stay on this device and are used only for breathing, pulse, and heart rhythm variation (HRV). The on-screen preview stays in memory for this session and is not saved.",
    cTelemetry: "Telemetry is off. Video is not saved in the cloud.",
    cStop: "You can turn the camera off at any time. Esc does it immediately.",
    cModes: "Live Camera reads the sensor. Sample Replay Mode is a recording, not a live reading.",
    statusCues: "Eyes-closed status",
    signalPaused: "Camera signal paused, holding steady pace.",
    warmingUp: "Warming up",
    pulseWindow: "Pulse 12s",
    breathWindow: "Breath 30s",
    hrvWindow: "HRV RMSSD 60s",
    tryCamera: "Try the camera again",
    resumed: "Tide resumed.",
    browserBanner: "Browser Replay Preview. Run Electron locally with a SmartSpectra key for live camera sensing.",
    samplePin: "SAMPLE REPLAY",
    cFrames: "Camera frames are processed in memory on this device. They are not stored and not uploaded.",
    cNetwork:
      "enableTelemetry: false stops telemetry sessions and readiness reports. Authenticated TLS calls to Presage servers still run for the key check and for measurement processing. This is not an offline mode and it is not anonymous telemetry.",
    cStorage:
      "Saved on this device, only if you leave them on: language, speech, tide sound, status voice, and camera choice. They live in page storage under nefastide.prefs. A remembered API key is encrypted by the desktop app and is not written into that entry. No breathing or pulse history is saved.",
    cDeletion: "Delete local preferences clears page storage and the encrypted desktop key in one step. There is no folder of saved frames.",
    cSdkTelemetry: "The SDK is constructed with enableTelemetry: false.",
    cAi: "Optional AI services: none. Cues are written in this app and spoken by the operating system.",
    consentRequired: "Confirm you are 18 or older and agree to the camera before it can open.",
    decoderMissing: "The measurement decoder is missing, so the camera stays off.",
    savedKey: "A key is saved on this device. It is not written into page storage.",
    keyStays: "The key stays in this field for the session. Remember stores it only in the encrypted desktop vault.",
    showPreview: "Show a small live preview",
    previewWaiting: "Preview is on. It appears after the first frame and is not saved.",
  },
  am: {
    tagline: "ያለ እይታ የሚመራ ትንፋሽ",
    homeTitle: "ሳይመለከቱ ሊከተሉት የሚችሉ ማዕበል።",
    lede: "በእንግሊዝኛ፣ በአማርኛ እና በአፋን ኦሮሞ የሚነገሩ አጫጭር ምልክቶች። ፍጥነቱ ከራስዎ ምት ሊጀምርና ወደ ደቂቃ ስድስት ትንፋሽ ሊቀርብ ይችላል።",
    waitingTide: "ማዕበሉ እየጠበቀ ነው።",
    disclaimer: "NefasTide ለ18 እና ከዚያ በላይ ለሆኑ ጎልማሶች የንቃተ ህሊና ትንፋሽ አጋር ነው። የዕለት ተዕለት መረጋጋት መሣሪያ ነው። ለምርመራ ወይም ለህክምና አይደለም። Not for diagnosis or treatment.",
    wellbeingBanner:
      "የዕለት ተዕለት ደህንነት ብቻ። Everyday wellbeing experience only. Not cleared for medical diagnosis, treatment, or clinical decision-making.",
    dOptIn: "ካሜራው እስክትስማሙ ድረስ ጠፍቷል። Esc ወዲያውኑ ያጠፋዋል።",
    dFrames: "ፍሬሞች በዚህ መሣሪያ ላይ ይቆያሉ። አይቀመጡም፣ አይላኩም።",
    dHistory: "የትንፋሽ ወይም የትርታ ታሪክ አይቀመጥም። የአካባቢ ምርጫዎችን መሰረዝ ይችላሉ።",
    dOnline: "ቀጥታ ስሜት ኢንተርኔት የሚፈልገው የPresage ቁልፍን ለማረጋገጥና ክሬዲት ለመቁጠር ብቻ ነው። ከመስመር ውጭ አይሰራም።",
    dTelemetry: "የአጠቃቀም ቴሌሜትሪ ጠፍቷል። ቀጥታ ሁኔታ ቁልፉን ለማረጋገጥና ክሬዲት ለመቁጠር Presageን አሁንም ይጠራል።",
    dLocal: "ምልክቶቹ በዚህ መተግበሪያ ውስጥ ተጽፈዋል። በዚህ መሣሪያ ላይ ይነገራሉ። የውጭ አገልግሎት አይጽፋቸውም።",
    optIn: "ለዚህ ክፍለ ጊዜ ካሜራው እንዲበራ እስማማለሁ።",
    liveAction: "ቀጥታ አጋር",
    timerAction: "ካሜራ የሌለው ሰዓት",
    agreeFirst: "ካሜራው ከመከፈቱ በፊት ከላይ ይስማሙ።",
    desktopOnly:
      "ቀጥታ ስሜት በዴስክቶፕ መተግበሪያው ይሰራል። ፍሬሞች በመሣሪያው ላይ ይቆያሉ፣ አይቀመጡም፣ አይላኩም። ኢንተርኔት ለቁልፍ ማረጋገጫና ለክሬዲት ቆጠራ ብቻ ነው። ካሜራ የሌለው ሰዓት እዚህ ይሰራል።",
    matchBreath: "መጀመሪያ ትንፋሼን አዛምድ",
    gentleAction: "ለስላሳ ማዕበል ጀምር",
    pause: "አሳርፍ",
    resume: "ቀጥል",
    stop: "አቁም",
    settings: "ቅንብሮች",
    speech: "የድምጽ አሰልጣኝ",
    speakTide: "ይውሰዱ፣ ይያዙ፣ ይልቀቁ ይበል",
    sound: "የማዕበል ድምጽ",
    apiKey: "የPresage ቁልፍ",
    rememberKey: "ቁልፉን በዚህ መሣሪያ ላይ አስታውስ",
    camera: "ካሜራ",
    cameraLocked: "ካሜራ ከመምረጥዎ በፊት ለመጠቀም ይስማሙ።",
    breathingOnlySetting: "የትንፋሽ ምልክቶች ብቻ",
    deletePrefs: "የአካባቢ ምርጫዎችን ሰርዝ",
    confirmDelete: "መሰረዙን አረጋግጥ",
    close: "ዝጋ",
    keyboard: "Space ያሳርፋል ወይም ይቀጥላል። R የተቀዳ ናሙና ይቀይራል። M የሁኔታ ድምጽን ያጠፋል። L ቋንቋ ይቀይራል። Esc ካሜራውን ያጠፋል።",
    guidedPace: "የሚመራ ፍጥነት",
    perMinute: "ትንፋሽ በደቂቃ",
    pulse: "ትርታ",
    breathing: "ትንፋሽ",
    rhythmVar: "የምት ልዩነት (HRV)",
    settling: "እየተስተካከለ",
    previewAlt: "ዝቅተኛ ጥራት ቅድመ እይታ። አልተቀመጠም።",
    previewOff: "ምንም ቅድመ እይታ አይቀመጥም።",
    language: "ቋንቋ",
    captionsNote: "ለቋንቋው ድምጽ ባይኖርም ጽሑፎቹ ይቆያሉ።",
    noHistory: "በዚህ መሣሪያ ላይ የትንፋሽ ወይም የትርታ ታሪክ አይቀመጥም።",
    reconnectBanner: "የPresage ቁልፍ ማረጋገጫ ተቋርጧል። ፍሬሞች አሁንም በዚህ መሣሪያ ላይ ናቸው። እንደገና በመገናኘት ላይ።",
    sampleCue: "ይህ የድምጽ አሰልጣኝ ናሙና ነው። የካሜራ ንባብ አይደለም።",
    sampleButton: "የናሙና ምልክት ስማ",
    gentleStarted: "ለስላሳ ማዕበል እየጀመረ ነው፣ ከዚያ ወደ ደቂቃ ስድስት ትንፋሽ ይቀርባል።",
    rhythmStarted: "ከእርስዎ ምት እየጀመረ፣ ወደ ደቂቃ ስድስት ትንፋሽ ይቀርባል።",
    markPrompt: "በሦስት ቀላል ትንፋሾች አናት ላይ Space ይጫኑ።",
    breathMark: "ትንፋሽ",
    uneven: "ምልክቶቹ አልተስማሙም። ሦስት ቀላል ትንፋሾችን እንደገና ይሞክሩ።",
    calibrating: "እየተስተካከለ ነው። ማዕበሉ የተረጋጋ ምልክት ይጠብቃል።",
    waiting: "የተረጋጋ ምልክት እንጠብቃለን።",
    paused: "ቆሟል።",
    inhale: "ይውሰዱ።",
    exhale: "ይልቀቁ።",
    hold: "ይያዙ።",
    moveCloser: "ትንሽ ይቅረቡ።",
    moveBack: "ትንሽ ወደኋላ ይሂዱ።",
    brighterLight: "ይበልጥ ብሩህ ብርሃን ያግኙ።",
    softerLight: "ብርሃኑ ጠንካራ ነው። ያለስሉ።",
    holdStill: "እስኪረጋ ድረስ አይንቀሳቀሱ።",
    ready: "ተዘጋጅተዋል። ማዕበሉን ይከተሉ።",
    faceCamera: "ፊትዎን ወደ ካሜራ ያዙሩ።",
    onePerson: "አንድ ሰው ብቻ ይታይ።",
    lowFps: "ምስሉ ቀርፋፋ ነው። እንጠብቃለን።",
    unstable: "እየተረጋጋ ነው። ማዕበሉ ይጠብቃል።",
    offline: "ካሜራ የሌለው ሰዓት። ካሜራም አውታረ መረብም የለም።",
    reconnecting: "የቁልፍ ማረጋገጫ ቆሟል። እንደገና እየሞከረ ነው።",
    reconnected: "የቁልፍ ማረጋገጫ ተመልሷል።",
    stopped: "ካሜራው ጠፍቷል።",
    blocked: "ይህ መሣሪያ የቀጥታ ክፍለ ጊዜ መክፈት አይችልም።",
    limited: "በዚህ መሣሪያ ላይ ቀጥታ ስሜት ውስን ነው።",
    inconclusive: "ዝግጁነቱ ገና ግልጽ አይደለም። ካሜራው ጠፍቷል።",
    keyRejected: "ቁልፉ አልተቀበለም። ካሜራው ጠፍቷል።",
    credits: "ለቀጥታ ክፍለ ጊዜ ክሬዲት አልቀረም። ሰዓቱ አሁንም ይሰራል።",
    configuration: "ምልክቶቹ መጀመር አልቻሉም። የትንፋሽ ምልክቶችን ብቻ ይሞክሩ፣ ወይም ሰዓቱን ይጠቀሙ።",
    cameraUnavailable: "ያ ካሜራ አልተከፈተም። በቅንብሮች ሌላ ይምረጡ፣ ወይም ሰዓቱን ይጠቀሙ።",
    sessionError: "የቀጥታ ክፍለ ጊዜ ቆሟል። ሰዓቱ አሁንም ይሰራል።",
    sessionEnded: "ምስሉ በጣም ቀርፋፋ ስለነበር የቀጥታ ክፍለ ጊዜ ተጠናቋል። ዝግጁ ሲሆኑ እንደገና ይጀምሩ። ሰዓቱ አሁንም ይሰራል።",
    prefsCleared: "የአካባቢ ምርጫዎች ተሰርዘዋል።",
    tideLabel: "የትንፋሽ ማዕበል",
    breathingOnly: "የትርታ ምልክቶች አልተጀመሩም። የትንፋሽ ምልክቶች ብቻ።",
    limitedContinue: "ቀጥታ ስሜት እዚህ ውስን ነው። ካሜራው የሚከፈተው ስለተስማሙ ብቻ ነው።",
    keyPlaceholder: "ቁልፍ ይለጥፉ",
    noCameras: "ካሜራ አልተገኘም። ሰዓቱን መጠቀም ይችላሉ።",
    defaultCamera: "ነባሪ ካሜራ",
    timerTitle: "ካሜራ የሌለው ሰዓት",
    liveTitle: "ቀጥታ አጋር",
    countdown: "እየተስተካከለ",
    disclosures: "ከመጀመርዎ በፊት",
    skip: "ወደ ማዕበሉ እለፍ",
    keyMissing: "በቅንብሮች የPresage ቁልፍ ያክሉ። ያለ እሱ ካሜራው ጠፍቶ ይቆያል።",
    hintSpace: "አሳርፍ ወይም ቀጥል",
    hintMute: "የሁኔታ ድምጽ",
    hintReplay: "የናሙና ማዕበል",
    hintLang: "ቀጣይ ቋንቋ",
    statusCamera: "ካሜራ",
    statusTide: "ማዕበል",
    statusReady: "ዝግጁ",
    statusLimited: "ውስን",
    statusBlocked: "ተዘግቷል",
    statusUnclear: "ግልጽ አይደለም",
    statusOff: "ጠፍቷል",
    statusLocked: "ተቆልፏል",
    adultNotice: "የ18+ ጎልማሶች ማስታወሻ",
    adultConfirm: "ዕድሜዬ 18 ወይም ከዚያ በላይ መሆኑን አረጋግጣለሁ።",
    adultRequired: "ካሜራው ከመከፈቱ በፊት ዕድሜዎ 18 ወይም ከዚያ በላይ መሆኑን ያረጋግጡ።",
    sampleReplay: "የተቀዳ ናሙና",
    sampleReplayNote: "የተቀዳ ናሙና። ካሜራም ቁልፍም የለም።",
    settlingLeft: "እየተስተካከለ፣ ወደ {n} ሰከንድ ቀርቷል",
    signalRate: "የመለኪያ ፍጥነት",
    signalRateIdle: "ቀጥታ ምልክት እስካሁን የለም",
    metricSlow: "የመለኪያ ዝማኔ ቀርፏል።",
    phaseChime: "የደረጃ ጥሪ",
    talking: "እየተናገሩ ነው",
    warmLeft: "{n} ሰ",
    liveCamera: "ቀጥታ ካሜራ",
    centerFace: "ፊትዎን በለስላሳ ብርሃን መካከል ያድርጉ",
    breathLocked: "የትንፋሽ ምልክት ተቆልፏል",
    audioPacer: "የድምጽ አመልካች",
    stale: "አልታደሰም",
    cAdult: "ከ18 ዓመት በላይ ለሆኑ ጎልማሶች ብቻ።",
    cWellness: "ለንቃተ ህሊና ትንፋሽ የዕለት ተዕለት መሣሪያ ነው። ለጤና ውሳኔ አይደለም።",
    cLocal: "የካሜራ ፍሬሞች በዚህ መሣሪያ ላይ ብቻ ይሰራሉ። ለትንፋሽ፣ ለትርታ እና ለምት ልዩነት ብቻ። ቅድመ እይታው ለዚህ ክፍለ ጊዜ በማስታወሻ ውስጥ ብቻ ነው፣ አይቀመጥም።",
    cTelemetry: "የአጠቃቀም ሪፖርት ጠፍቷል። ቪዲዮ ወደ ደመና አይላክም።",
    cStop: "ካሜራውን በማንኛውም ጊዜ ማጥፋት ይችላሉ። Esc ወዲያውኑ ያጠፋዋል።",
    cModes: "ቀጥታ ካሜራ ዳሳሹን ያነባል። የተቀዳ ናሙና ቀረጻ ነው፣ ቀጥታ ንባብ አይደለም።",
    statusCues: "ያለ እይታ የሁኔታ ድምጽ",
    signalPaused: "የካሜራ ምልክት ቆሟል። ፍጥነቱ በተረጋጋ ሁኔታ ይቀጥላል።",
    warmingUp: "እየተዘጋጀ ነው",
    pulseWindow: "ትርታ 12 ሰ",
    breathWindow: "ትንፋሽ 30 ሰ",
    hrvWindow: "HRV RMSSD 60 ሰ",
    tryCamera: "ካሜራውን እንደገና ሞክር",
    resumed: "ማዕበሉ ቀጥሏል።",
    browserBanner: "የአሳሽ ናሙና። ቀጥታ ካሜራ ለመክፈት Electronን በPresage ቁልፍ ያስኪዱ።",
    samplePin: "SAMPLE REPLAY",
    cFrames: "የካሜራ ፍሬሞች በዚህ መሣሪያ ማስታወሻ ውስጥ ብቻ ይሰራሉ። አይቀመጡም፣ አይላኩም።",
    cNetwork: "ቴሌሜትሪ ጠፍቷል። የቁልፍ ማረጋገጫና መለኪያ አሁንም በTLS ወደ Presage ይሄዳል። ይህ ከመስመር ውጭ አይደለም።",
    cStorage: "ቋንቋ፣ ንግግር፣ ድምጽ፣ የሁኔታ ድምጽ እና ካሜራ ሲስማሙ ብቻ በገጽ ማከማቻ nefastide.prefs ይቀመጣሉ። የተዘነበ ቁልፍ በዴስክቶፕ ይመሰጠራል እንጂ በዚያ ግቤት አይጻፍም። የትንፋሽ ታሪክ አይቀመጥም።",
    cDeletion: "የአካባቢ ምርጫዎችን ሰርዝ የገጽ ማከማቻን እና የተመሰጠረውን ቁልፍ በአንድ ጊዜ ያጸዳል። የተቀመጡ ፍሬሞች ማህደር የለም።",
    cSdkTelemetry: "SDK የሚጀምረው ቴሌሜትሪ ጠፍቶ ነው።",
    cAi: "አማራጭ የውጭ አገልግሎት የለም። ምልክቶቹ በዚህ መተግበሪያ ተጽፈው በመሣሪያው ይነገራሉ።",
    consentRequired: "ካሜራው ከመከፈቱ በፊት 18 ወይም ከዚያ በላይ መሆንዎን ያረጋግጡ እና ይስማሙ።",
    decoderMissing: "የመለኪያ መፍቻ የለም። ካሜራው ጠፍቷል።",
    savedKey: "ቁልፉ በዚህ መሣሪያ ተቀምጧል። በገጽ ማከማቻ አልተጻፈም።",
    keyStays: "ቁልፉ ለዚህ ክፍለ ጊዜ በዚህ ሳጥን ይቆያል። ማስታወሻው በተመሰጠረ የዴስክቶፕ ማከማቻ ብቻ ይቀመጣል።",
    showPreview: "አጭር የካሜራ እይታ አሳይ",
    previewWaiting: "እይታው በርቷል። ከመጀመሪያው ፍሬም በኋላ ይታያል። አይቀመጥም።",
  },
  om: {
    tagline: "Hafuura ija malee qajeelfame",
    homeTitle: "Yaa'ii osoo hin ilaalin hordofuu dandeessan.",
    lede: "Gorsa gabaabaa Afaan Ingiliffaa, Amaariffaa fi Afaan Oromootiin. Saffisni dhahannaa keessan irraa jalqabee gara hafuura jahaa daqiiqatti dhiyaachuu danda'a.",
    waitingTide: "Yaa'ichi eegaa jira.",
    disclaimer: "NefasTide gargaaraa hafuuraa of hubannoo nama guddaa 18 fi isaa oliiti. Meeshaa tasgabbii guyyaa guyyaati. Murtoo qorannoo yookaan yaalaaf miti. Not for diagnosis or treatment.",
    wellbeingBanner:
      "Tasgabbii guyyaa guyyaa qofa. Everyday wellbeing experience only. Not cleared for medical diagnosis, treatment, or clinical decision-making.",
    dOptIn: "Kaameeraan hanga hayyamtanitti cufaadha. Esc yeruma sanatti cufa.",
    dFrames: "Fireemonni meeshaa kana irratti hafa. Hin kuufamu, hin ergamu.",
    dHistory: "Seenaan hafuuraa yookaan dhahannaa hin kuufamu. Filannoo naannoo haquu dandeessu.",
    dOnline:
      "Hubannoon kallattii interneetii furtuu Presage mirkaneessuu fi kirediitii lakkaa'uuf qofa barbaada. Offline hin hojjetu.",
    dTelemetry: "Odeeffannoon itti fayyadamaa cufaadha. Haalli kallattii furtuu mirkaneessuu fi kirediitii lakkaa'uuf Presage ammas ni waama.",
    dLocal: "Gorsi appii kana keessatti barreffama, meeshaa kanatti dubbifamas. Tajaajilli alaa hin barreessu.",
    optIn: "Kaameeraan turtii kanaaf banamuuf nan hayyama.",
    liveAction: "Gargaaraa kallattii",
    timerAction: "Sa'aatii kaameeraa malee",
    agreeFirst: "Kaameeraan dura hayyamuu qaba.",
    desktopOnly:
      "Hubannoon kallattii appii deeskitooppii irratti hojjeta. Fireemonni meeshaa irratti hafa, hin kuufamu, hin ergamu. Interneetiin mirkaneessa furtuu fi lakkaa'insa kirediitiif qofa. Sa'aatii kaameeraa malee asitti hojjeta.",
    matchBreath: "Dursa hafuura koo walsimsiisi",
    gentleAction: "Yaa'ii laafaa jalqabi",
    pause: "Dhaabi",
    resume: "Itti fufi",
    stop: "Cufi",
    settings: "Qindaa'ina",
    speech: "Gorsa dubbii",
    speakTide: "Fudhadhaa, qabadhaa, baasaa dubbadhu",
    sound: "Sagalee yaa'ii",
    apiKey: "Furtuu Presage",
    rememberKey: "Furtuu kana meeshaa kana irratti yaadadhu",
    camera: "Kaameeraa",
    cameraLocked: "Kaameeraa filachuu dura hayyamuu qabdu.",
    breathingOnlySetting: "Mallattoo hafuuraa qofa",
    deletePrefs: "Filannoo naannoo haqi",
    confirmDelete: "Haqiinsa mirkaneessi",
    close: "Cufi",
    keyboard: "Space dhaaba yookaan itti fufa. R fakkeenya galmaa'e jijjiira. M sagalee haalaa cufa. L afaan jijjiira. Esc kaameeraa cufa.",
    guidedPace: "Saffisa qajeelfame",
    perMinute: "hafuura daqiiqatti",
    pulse: "Dhahannaa",
    breathing: "Hafuura",
    rhythmVar: "Garaagarummaa dhahannaa (HRV)",
    settling: "Sirreeffamaa",
    previewAlt: "Ilaalcha sadarkaa gadaanaa. Hin kuufamne.",
    previewOff: "Ilaalchi tokkollee hin kuufamu.",
    language: "Afaan",
    captionsNote: "Sagaleen afaanichaa hin jiraanneyyuu barreeffamni ni tura.",
    noHistory: "Seenaan hafuuraa yookaan dhahannaa meeshaa kana irratti hin kuufamu.",
    reconnectBanner:
      "Mirkaneessi furtuu Presage cite. Fireemonni ammayyuu meeshaa kana irratti jiru. Irra deebi'ee wal qunnamsiisaa jira.",
    sampleCue: "Kun fakkeenya gorsa dubbiiti. Dubbisiisa kaameeraa miti.",
    sampleButton: "Fakkeenya gorsaa dhaggeeffadhu",
    gentleStarted: "Yaa'ii laafaa jalqabaa jira, sana booda gara hafuura jahaa daqiiqatti dhiyaata.",
    rhythmStarted: "Dhahannaa keessan irraa jalqaba, sana booda gara hafuura jahaa daqiiqatti dhiyaata.",
    markPrompt: "Hafuura salphaa sadii irra Space cuqaasaa.",
    breathMark: "Hafuura",
    uneven: "Mallattoonni wal hin simne. Hafuura salphaa sadii irra deebi'aa yaalaa.",
    calibrating: "Sirreeffamaa jira. Yaa'ichi mallattoo tasgabbaa'aa eega.",
    waiting: "Mallattoo tasgabbaa'aa eegaa jira.",
    paused: "Dhaabateera.",
    inhale: "Fudhadhaa.",
    exhale: "Baasaa.",
    hold: "Qabadhaa.",
    moveCloser: "Xiqqoo dhiyaadhaa.",
    moveBack: "Xiqqoo duuba deebi'aa.",
    brighterLight: "Ifa caalu barbaadaa.",
    softerLight: "Ifni jabaadha. Laafisaa.",
    holdStill: "Hanga tasgabbaa'utti hin socho'inaa.",
    ready: "Qophooftaniittu. Yaa'icha hordofaa.",
    faceCamera: "Fuula keessan gara kaameeraatti godhaa.",
    onePerson: "Nama tokko qofa haa mul'atu.",
    lowFps: "Suuraan suutaadha. Eegaa jira.",
    unstable: "Ammayyuu tasgabbaa'aa jira. Yaa'ichi ni eega.",
    offline: "Sa'aatii kaameeraa malee. Kaameeraan interneetilleen hin jiru.",
    reconnecting: "Mirkaneessi furtuu dhaabbate. Irra deebi'aa jira.",
    reconnected: "Mirkaneessi furtuu deebi'eera.",
    stopped: "Kaameeraan cufameera.",
    blocked: "Meeshaan kun tajaajila kallattii banuu hin danda'u.",
    limited: "Hubannoon kallattii meeshaa kana irratti murtaa'aadha.",
    inconclusive: "Qophiin amma ifa miti. Kaameeraan cufaadha.",
    keyRejected: "Furtuun hin fudhatamne. Kaameeraan cufaadha.",
    credits: "Kirediitiin tajaajila kallattiif hin hafne. Sa'aatiin ammayyuu hojjeta.",
    configuration: "Mallattoonni jalqabuu hin dandeenye. Mallattoo hafuuraa qofa yaalaa, yookaan sa'aatii fayyadamaa.",
    cameraUnavailable: "Kaameeraan sun hin banamne. Qindaa'ina keessatti kan biraa filadhaa, yookaan sa'aatii fayyadamaa.",
    sessionError: "Tajaajilli kallattii dhaabbate. Sa'aatiin ammayyuu hojjeta.",
    sessionEnded: "Suuraan baay'ee suutaa waan turteef tajaajilli kallattii xumurameera. Qophooftanii irra deebi'aa jalqabaa. Sa'aatiin ammayyuu hojjeta.",
    prefsCleared: "Filannoon naannoo haqameera.",
    tideLabel: "Yaa'ii hafuuraa",
    breathingOnly: "Mallattoonni dhahannaa hin jalqabne. Mallattoo hafuuraa qofa.",
    limitedContinue: "Hubannoon kallattii asitti murtaa'aadha. Kaameeraan waan hayyamtaniif qofa banama.",
    keyPlaceholder: "Furtuu maxxansaa",
    noCameras: "Kaameeraan hin argamne. Sa'aatii fayyadamuu dandeessu.",
    defaultCamera: "Kaameeraa durtii",
    timerTitle: "Sa'aatii kaameeraa malee",
    liveTitle: "Gargaaraa kallattii",
    countdown: "Sirreeffamaa",
    disclosures: "Jalqabuu dura",
    skip: "Gara yaa'ichaa darbi",
    keyMissing: "Furtuu Presage qindaa'ina keessatti dabaladhaa. Furtuu malee kaameeraan cufaadha.",
    hintSpace: "Dhaabi yookaan itti fufi",
    hintMute: "Sagalee haalaa",
    hintReplay: "Fakkeenya deebisi",
    hintLang: "Afaan itti aanu",
    statusCamera: "Kaameeraa",
    statusTide: "Yaa'ii",
    statusReady: "Qophaa'e",
    statusLimited: "Murtaa'aa",
    statusBlocked: "Cufame",
    statusUnclear: "Ifa miti",
    statusOff: "Cufaadha",
    statusLocked: "Qabame",
    adultNotice: "Beeksisa ga'eessota 18+",
    adultConfirm: "Umuriin koo 18 yookaan isaa ol ta'uu nan mirkaneessa.",
    adultRequired: "Kaameeraan dura umurii keessan 18 yookaan isaa ol ta'uu mirkaneessaa.",
    sampleReplay: "Fakkeenya galmaa'e",
    sampleReplayNote: "Fakkeenya galmaa'e. Kaameeraan furtuunis hin jiru.",
    settlingLeft: "Sirreeffamaa, sekondii {n} hafe",
    signalRate: "Saffisa mallattoo",
    signalRateIdle: "Mallattoon kallattii ammatti hin jiru",
    metricSlow: "Haaromsi safaraa suutaadha.",
    phaseChime: "Sagalee sararaa",
    talking: "Haasa'aa jiru",
    warmLeft: "{n}s",
    liveCamera: "Kaameera kallattii",
    centerFace: "Fuula keessan ifa laafaa gidduutti godhaa",
    breathLocked: "Mallattoon hafuuraa qabameera",
    audioPacer: "Sagalee gargaaraa",
    stale: "Haaraa miti",
    cAdult: "Namoota 18 fi isaa oliif qofa.",
    cWellness: "Meeshaa tasgabbii hafuuraa of hubannootti. Murtoo fayyaatiif miti.",
    cLocal: "Fureemoonni kaameeraa meeshaa kanarratti qofa hojjetu. Hafuura, dha'annaa fi garaagarummaa dhahannaaf qofa. Ilaalchi yeroo kanaa yaadannoo qofa keessa jira, hin kuufamu.",
    cTelemetry: "Gabaasni itti fayyadamaa cufaadha. Viidiyoon duumessa hin seenu.",
    cStop: "Kaameera yeroo barbaaddanitti cufuu dandeessu. Esc yeruma sanatti cufa.",
    cModes: "Kaameera kallattii sensorii dubbisa. Fakkeenya galmaa'e galmeedha, dubbisuu kallattii miti.",
    statusCues: "Sagalee haalaa ija malee",
    signalPaused: "Mallattoon kaameeraa dhaabateera. Saffisni tasgabbaa'ee itti fufa.",
    warmingUp: "Qophaa'aa jira",
    pulseWindow: "Dhahannaa 12s",
    breathWindow: "Hafuura 30s",
    hrvWindow: "HRV RMSSD 60s",
    tryCamera: "Kaameera irra deebi'ii yaali",
    resumed: "Yaa'ichi itti fufeera.",
    browserBanner: "Fakkeenya sakata'aa. Kaameera kallattiif Electron furtuu Presage waliin jalqabsiisi.",
    samplePin: "SAMPLE REPLAY",
    cFrames: "Fureemonni kaameeraa yaadannoo meeshaa kanaa qofa keessatti hojjetu. Hin kuufamu, hin ergamu.",
    cNetwork: "Telemetiriin cufaadha. Mirkaneessi furtuu fi safarri ammas TLS ttiin gara Presage deemu. Kun offline miti.",
    cStorage: "Afaan, dubbii, sagalee, sagalee haalaa fi kaameeraan yoo yaadataman qofa kuusaa fuulaa nefastide.prefs keessa jiru. Furtuun yaadatamte appii deeskitooppiitiin iccitomfamti, galmee sana keessatti hin barreeffamtu. Seenaan hafuuraa hin kuufamu.",
    cDeletion: "Filannoo naannoo haqi kuusaa fuulaa fi furtuu iccitomfame yeroo tokkotti ni qulqulleessa. Galmeen fureemii hin jiru.",
    cSdkTelemetry: "SDK telemetirii cufamee ijaaramu.",
    cAi: "Tajaajilli filannoo alaa hin jiru. Gorsi appii kana keessatti barreffamee meeshaa kanatti dubbifama.",
    consentRequired: "Kaameeraan dura waggaa 18 yookaan isaa ol ta'uu kee mirkaneessi fi hayyami.",
    decoderMissing: "Hiikkaan safartuu hin jiru. Kaameeraan cufaadha.",
    savedKey: "Furtuun meeshaa kana irratti kuufameera. Kuusaa fuulaa keessatti hin barreeffamne.",
    keyStays: "Furtuun turtii kanaaf sanduuqa kana keessa tura. Yaadannoon kuusaa deeskitooppii iccitomfame qofa.",
    showPreview: "Ilaalcha kaameeraa xiqqoo agarsiisi",
    previewWaiting: "Ilaalchi banaadha. Fireemii jalqabaa booda ni mul'ata. Hin kuufamu.",
  },
};

/**
 * @param {unknown} locale
 * @returns {Locale}
 */
export function normalizeLocale(locale) {
  if (locale === "am" || locale === "om" || locale === "en") return locale;
  return "en";
}

/**
 * @param {unknown} locale
 * @param {string} key
 * @returns {string}
 */
export function translate(locale, key) {
  const lang = normalizeLocale(locale);
  return COPY[lang][key] ?? COPY.en[key] ?? key;
}

/**
 * @param {unknown} locale
 * @param {unknown} seconds
 */
export function formatSettle(locale, seconds) {
  const n = Math.max(0, Math.round(Number(seconds)));
  const safe = Number.isFinite(n) ? n : 0;
  return translate(locale, "settlingLeft").replaceAll("{n}", String(safe));
}

/**
 * @param {unknown} locale
 * @param {unknown} seconds
 */
export function formatWarm(locale, seconds) {
  const n = Math.max(0, Math.round(Number(seconds)));
  const safe = Number.isFinite(n) ? n : 0;
  return translate(locale, "warmLeft").replaceAll("{n}", String(safe));
}

/**
 * @param {unknown} locale
 * @returns {string}
 */
export function speechLang(locale) {
  const lang = normalizeLocale(locale);
  if (lang === "am") return "am-ET";
  if (lang === "om") return "om-ET";
  return "en-US";
}

/**
 * @param {unknown} locale
 * @param {number} n
 * @returns {string}
 */
export function formatMark(locale, n) {
  return `${translate(locale, "breathMark")} ${n} / 3`;
}

/**
 * @param {unknown} value
 * @returns {string}
 */
function asText(value) {
  if (value == null) return "";
  if (typeof value === "number" || typeof value === "string" || typeof value === "boolean") {
    return String(value);
  }
  if (typeof value === "object") {
    const named =
      /** @type {{ name?: unknown, code?: unknown }} */ (value).name ??
      /** @type {{ code?: unknown }} */ (value).code ??
      "";
    return String(named);
  }
  return "";
}

const VALIDATION_CUES = {
  0: "ready",
  1: "faceCamera",
  2: "onePerson",
  3: "faceCamera",
  5: "brighterLight",
  6: "softerLight",
  7: "moveCloser",
  10: "holdStill",
  11: "lowFps",
  12: "holdStill",
  13: "moveBack",
  14: "moveCloser",
  15: "faceCamera",
  16: "faceCamera",
  17: "faceCamera",
};

/**
 * Pick a short coach line from a validation code and hint.
 * Returns a copy key, or null when there is nothing new to say.
 * @param {unknown} code
 * @param {unknown} hint
 * @returns {string | null}
 */
export function cueFromValidation(code, hint) {
  if ((code == null || code === "") && (hint == null || hint === "")) return null;
  const numeric =
    typeof code === "number"
      ? code
      : typeof code === "string" && /^\d+$/.test(code)
        ? Number(code)
        : null;
  if (numeric != null && Object.prototype.hasOwnProperty.call(VALIDATION_CUES, numeric)) {
    return VALIDATION_CUES[/** @type {keyof typeof VALIDATION_CUES} */ (numeric)];
  }
  if (code === "OK") return "ready";
  const blob = `${asText(code)} ${asText(hint)}`.toLowerCase();
  if (!blob.trim()) return null;
  if (/multiple/.test(blob)) return "onePerson";
  if (/no[_\s-]?face|face not|no face/.test(blob)) return "faceCamera";
  if (/too bright|harsh/.test(blob)) return "softerLight";
  if (/light|dark|illum|bright|exposure/.test(blob)) return "brighterLight";
  if (/too close|move back|step back/.test(blob)) return "moveBack";
  if (/closer|distance|too far|chest/.test(blob)) return "moveCloser";
  if (/frame|fps|slow/.test(blob)) return "lowFps";
  if (/motion|still|shake|hold|movement/.test(blob)) return "holdStill";
  if (/\bok\b|good|pass/.test(blob)) return "ready";
  return null;
}
