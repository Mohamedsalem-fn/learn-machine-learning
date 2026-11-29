/**
 * -------------------------------------------------------------------------------
 * Author: Mohamed Salem (Expert AI Engineer & Automation Architect)
 * Focus: AI Engineering | Automation | LLMs | Agentic Systems | MLOps
 * Copyright (c) 2026. All Rights Reserved.
 * -------------------------------------------------------------------------------
 */

export const UI_TRANSLATIONS = {
  en: {
    loaderInit: 'Initializing 3D Lab',
    navHome: 'Home',
    navLessons: 'Lessons',
    navConcepts: 'Concepts',
    navReference: 'Reference',
    navSettings: 'Settings',
    navLanguage: 'Language',
    engineeredBy: 'Engineered by',
    subObserve: 'Observe',
    subTune: 'Tune',
    subTrain: 'Train',
    subUnderstand: 'Understand',
    viewHint: 'Drag or WASD to pan · Q / E to rotate · Scroll to zoom',
    monitorTitle: 'Loss & Graph',
    statusLabel: 'SOLVER',
    tabOverview: 'Overview',
    tabTensors: 'Math & Tensors',
    tabSteps: 'How It Works',
    tabSpecs: 'Hyperparams',
    pythonLab: 'Python Lab',
    consoleTitle: 'Training Monitor',
    lessonsHeading: 'Lessons',
    allLessons: 'All ML Lessons',
    conceptsTitle: '3D Scene Components',
    referenceTitle: 'Controls & Shortcuts',
    settingsTitle: 'Lab Preferences',
    languageTitle: 'Interface Language',
    themeLabel: 'Dark Studio Theme',
    gridLabel: '3D Floor Grid',
    labelsLabel: 'Callout Labels',
    soundLabel: 'Audio Feedback',
    rotateLabel: 'Gentle Auto-Orbit',
    motionLabel: 'Reduced Motion',
    resetProgress: 'Reset Course Progress',
    confirmReset: 'Reset all completed lessons and progress?',
    langBadge: 'AR',
    thSymbol: 'Symbol',
    thRole: 'Role in Model',
    thShape: 'Tensor / Meaning',
    tracks: {
      Foundations: 'Foundations',
      Supervised: 'Supervised',
      Unsupervised: 'Unsupervised',
      Evaluation: 'Evaluation',
      'Deep Learning': 'Deep Learning',
      'Modern AI': 'Modern AI'
    }
  },
  ar: {
    loaderInit: 'جاري تهيئة المختبر ثلاثي الأبعاد',
    navHome: 'الرئيسية',
    navLessons: 'الدروس',
    navConcepts: 'المكوّنات',
    navReference: 'الاختصارات',
    navSettings: 'الإعدادات',
    navLanguage: 'اللغة',
    engineeredBy: 'هندسة وتطوير',
    subObserve: 'شاهد',
    subTune: 'اضبط',
    subTrain: 'درّب',
    subUnderstand: 'افهم',
    viewHint: 'اسحب أو WASD للتحريك · Q / E للدوران · التمرير للتقريب',
    monitorTitle: 'الخسارة والرسم',
    statusLabel: 'المحرك',
    tabOverview: 'نظرة عامة',
    tabTensors: 'الرياضيات والمصفوفات',
    tabSteps: 'كيف يعمل',
    tabSpecs: 'المعاملات',
    pythonLab: 'مختبر بايثون',
    consoleTitle: 'مراقب التدريب الحي',
    lessonsHeading: 'منهج الدروس',
    allLessons: 'جميع دروس تعلم الآلة',
    conceptsTitle: 'عناصر المشهد ثلاثي الأبعاد',
    referenceTitle: 'التحكم واختصارات لوحة المفاتيح',
    settingsTitle: 'تفضيلات المختبر',
    languageTitle: 'لغة الواجهة',
    themeLabel: 'الوضع الداكن المسطح',
    gridLabel: 'شبكة الأرضية ثلاثية الأبعاد',
    labelsLabel: 'بطاقات التوضيح العائمة',
    soundLabel: 'المؤثرات الصوتية',
    rotateLabel: 'دوران تلقائي هادئ',
    motionLabel: 'تقليل الحركة',
    resetProgress: 'إعادة ضبط تقدم الدورة',
    confirmReset: 'هل تريد مسح جميع الدروس المنجزة؟',
    langBadge: 'EN',
    thSymbol: 'الرمز',
    thRole: 'الدور في النموذج',
    thShape: 'الشكل / المعنى الرياضي',
    tracks: {
      Foundations: 'الأساسيات',
      Supervised: 'التعلم الموجّه',
      Unsupervised: 'التعلم غير الموجّه',
      Evaluation: 'التقييم والضبط',
      'Deep Learning': 'التعلم العميق',
      'Modern AI': 'الذكاء الحديث'
    }
  }
};

export const LESSON_AR = {
  tensors: {
    title: '١. البيانات والأوزان',
    heading: 'البيانات والسمات والأوزان',
    lede: 'تبدأ كل خوارزمية تعلم آلي بمتجه سمات X تضربه في أوزان w مع انحياز b لإنتاج التنبؤ ŷ = w₁x₁ + w₂x₂ + b.'
  },
  'linear-regression': {
    title: '٢. الانحدار الخطي',
    heading: 'الانحدار الخطي ومربع الخطأ',
    lede: 'يمر مستوى الانحدار عبر سحابة البيانات لتقليل متوسط مربع الخطأ (MSE) الممثل بالأعمدة الحمراء العمودية.'
  },
  'gradient-descent': {
    title: '٣. الانحدار التدرجي',
    heading: 'أسطح الخسارة والانحدار التدرجي',
    lede: 'تتدحرج كرة المعاملات نحو أدنى وادي في سطح الخسارة باتجاه معاكس للمشتقة. جرب معدل تعلم مرتفعاً لترى التذبذب!'
  },
  'logistic-regression': {
    title: '٤. الانحدار اللوجستي',
    heading: 'الانحدار اللوجستي ودالة Sigmoid',
    lede: 'تحوّل دالة السيغمويد المجموع الخطي إلى احتمال بين 0 و 1، فتشكل موجة ناعمة تفصل بين فئتي التصنيف.'
  },
  knn: {
    title: '٥. أقرب الجيران KNN',
    heading: 'خوارزمية أقرب K جيران',
    lede: 'تطلق نقطة الاستعلام أشعة مسافة نحو أقرب K جيران في الفضاء وتصنّف نفسها بأغلبية الأصوات دون تدريب مسبق.'
  },
  'decision-tree': {
    title: '٦. شجرة القرار',
    heading: 'أشجار القرار ومعامل Gini',
    lede: 'تقسّم شجرة القرار فضاء السمات بسلسلة من الشروط المتعامدة حتى تصبح كل ورقة نقية قدر الإمكان.'
  },
  'random-forest': {
    title: '٧. الغابة العشوائية',
    heading: 'الغابات العشوائية والتجميع Bagging',
    lede: 'تدرب الغابة عدة أشجار مستقلة على عينات عشوائية ثم تجمع تصويتها لتقليل التباين ومنع فرط التكيف.'
  },
  svm: {
    title: '٨. آلة المتجهات SVM',
    heading: 'SVM وحيلة النواة Kernel Trick',
    lede: 'لا يمكن لمستوى مسطح فصل الحلقات المتداخلة في بُعدين؛ ترفع نواة RBF الحلقة الداخلية للأعلى ليفصلها مستوى الهامش الأقصى.'
  },
  kmeans: {
    title: '٩. تجميع K-Means',
    heading: 'التجميع العنقودي K-Means',
    lede: 'تقفز المراكز المتوهجة تكرارياً نحو متوسط النقاط الأقرب إليها حتى تستقر العناقيد وتنخفض قيمة Inertia.'
  },
  pca: {
    title: '١٠. تحليل المكونات PCA',
    heading: 'تحليل المكونات الرئيسية',
    lede: 'يكتشف PCA المحاور المتعامدة ذات التباين الأعلى في البيانات ويسقط النقاط ثلاثية الأبعاد على مستوٍ منخفض الأبعاد.'
  },
  regularization: {
    title: '١١. فرط التكيف وRidge',
    heading: 'فرط التكيف والتنظيم L2 Ridge',
    lede: 'كثير الحدود عالي الدرجة يلاحق الضجيج ويرفع خطأ التحقق، بينما يكبح معامل Ridge α الأوزان الضخمة لتعود التعميمية.'
  },
  evaluation: {
    title: '١٢. مصفوفة الارتباك',
    heading: 'مصفوفة الارتباك وعتبة ROC',
    lede: 'حرّك عتبة القرار لترى التبادل الحي بين الدقة (Precision) والاستدعاء (Recall) وتغيّر ارتفاع أعمدة TP وFP وFN وTN.'
  },
  'neural-network': {
    title: '١٣. الشبكة العصبية',
    heading: 'الشبكات العصبية والانتشار العكسي',
    lede: 'تتعاون الطبقة المخفية لحل مسألة XOR غير الخطية عبر تمرير إشارات أمامية ثم عكسية لتحديث الأوزان.'
  },
  cnn: {
    title: '١٤. الشبكة الالتفافية CNN',
    heading: 'الشبكات العصبية الالتفافية',
    lede: 'ينزلق مرشح 3×3 عبر مصفوفة الصورة البكسلية لاستخراج الحواف والأنماط المكانية وتكوين خريطة السمات.'
  },
  embeddings: {
    title: '١٥. التضمين الدلالي',
    heading: 'فضاء المتجهات الدلالية Embeddings',
    lede: 'تُمثّل الكلمات كمتجهات في فضاء هندسي حيث تعبر الاتجاهات عن العلاقات الدلالية مثل King - Man + Woman ≈ Queen.'
  },
  attention: {
    title: '١٦. آلية الانتباه',
    heading: 'الانتباه الذاتي والمحولات Transformers',
    lede: 'تحسب كل كلمة مصفوفات الاستعلام والمفتاح والقيمة Q, K, V لتربط الجسور الأقوى بالكلمات الأكثر صلة في السياق.'
  }
};
