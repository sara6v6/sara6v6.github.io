const translations = {
  ja: {
    navResearch: "研究領域", navProjects: "プロジェクト", navAwards: "受賞・資格", navPortfolio: "資料", navContact: "連絡先", toggleNavigation: "ナビゲーションを開閉",
    heroEyebrow: "教育技術 · VR研究 · HCI設計", heroSubtitle: "VR拡張 / 身体化インタラクション / HCI / 学習テクノロジー", heroTagline: "仮想身体と没入型メディアが、人間の知覚、主体感、学習をどのように変容させうるのかを探究しています。", viewProjects: "プロジェクトを見る", viewCV: "出願資料", explore: "自己紹介へ",
    mapTitle: "研究領域の交差点", mapCenter: "VR・身体化インタラクション", mapLearning: "学習体験デザイン", mapHci: "HCI", mapAi: "人間拡張", mapImmersive: "没入型・身体化学習",
    aboutEyebrow: "自己紹介", aboutTitle: "仮想身体と人間経験の境界を探究する学習テクノロジーの実践者。", aboutBody: "私の関心は、人間とコンピュータの相互作用、身体化認知、学習テクノロジーの交差点にあります。特に、バーチャルリアリティを含む没入型環境が、人間の知覚を拡張し、主体感を支え、学習や省察のあり方をどのように変えうるのかに関心を持っています。インタラクティブ学習システム、VRプロトタイプ設計、HCIに関する実践を通じて、大学院でこの問いをさらに発展させるための基盤を培ってきました。",
    researchEyebrow: "研究領域", researchTitle: "身体化された没入型インタラクションへ向かう四つの研究軸。", researchIntro: "VR研究の方向性を、HCI、学習体験デザイン、AI支援教育に関する実践経験によって支えています。",
    evidenceAnchor: "関連プロジェクト", focus1Title: "没入型・身体化学習", focus1Body: "VR、マルチモーダルメディア、身体化インタラクションが、知覚、主体感、学習をどのように拡張しうるかを探究します。", focus1Evidence: "VRリプレイと自己効力感に関する研究プロトタイプ", focus2Title: "人間とコンピュータの相互作用", focus2Body: "インタフェース、相互作用、ユーザーニーズが、アクセシブルで意味のある技術利用をどのように支えるかを探究します。", focus2Evidence: "高齢者向けスマートデバイス・デジタルリテラシー講座", focus3Title: "学習体験デザイン", focus3Body: "包摂的で身体化され、実証的根拠に基づくテクノロジー媒介型の学習経験を設計します。", focus3Evidence: "生物趣味課堂；卒業論文研究", focus4Title: "AI支援教育", focus4Body: "言語モデルとデータ分析が、省察、フィードバック、学習分析をどのように支援できるかを探究します。", focus4Evidence: "教師の振り返り発話を対象としたLLM研究プロジェクト",
    projectsEyebrow: "主要プロジェクト", projectsTitle: "応用研究と学習デザイン。", projectsIntro: "インタラクティブ学習システム、HCI、AI支援分析、包摂的デザイン、VR研究プロトタイプに関する経験を示すプロジェクトです。",
    projectType: "プロジェクト種別", contribution: "担当内容", evidenceStatus: "エビデンス", methods: "手法", viewCaseStudy: "ケーススタディを見る", backPortfolio: "ポートフォリオへ戻る", completed: "完了", inProgress: "進行中", ongoing: "継続中", exploratory: "研究参加",
    p1Visual: "インタフェースプレビュー", p1Cover: "インタフェースプレビュー", p1Category: "インタラクティブ学習システム / 教育メディア", p1Title: "インタラクティブ学習システム「生物趣味課堂——変酸的牛乳」", p1Body: "生物学的プロセスを可視化し、学習者が酸性化の仕組みを直感的に理解できるよう設計したインタラクティブ教材です。", p1Type: "インタラクティブ学習システム / 教育メディア", p1Contribution: "デザイナー・開発者 / 教育メディアデザイナー", p1Evidence: "中国大学生コンピュータデザインコンテスト 全国二等賞",
    p2Visual: "VRプロトタイプ", p2Cover: "VRプロトタイプ", p2Category: "VR・身体化学習・HCI", p2Status: "公開プロトタイプ", p2Title: "VR身体化学習プロトタイプ", p2Body: "身体化インタラクションの手がかりが、空間的プレゼンス、主体感、認知的エンゲージメント、学習実感とどのように関係しうるかを探るブラウザベースのWebVR研究プロトタイプです。", p2Type: "VR・身体化学習・HCI", p2Contribution: "研究設計・プロトタイプ開発", p2Evidence: "WebVRプロトタイピング、身体化インタラクション設計、視線ベース操作、行動ログ、自記式評価", p2DemoLink: "ライブデモを開く", p2RepoLink: "GitHubリポジトリを見る",
    p3Visual: "研究リポジトリ", p3Cover: "研究リポジトリ", p3Category: "オープン研究リポジトリ", p3Title: "身体化学習 GitHubリポジトリ", p3Body: "身体化学習研究を支えるプロトタイプ、実験、技術ノートを継続的にまとめるリポジトリです。", p3Type: "オープン研究リポジトリ", p3Contribution: "研究ノート / プロトタイプ / ドキュメント", p3Evidence: "リポジトリリンク追加予定",
    p4Visual: "テキスト分析", p4Cover: "テキスト分析", p4Category: "AI支援による省察分析", p4Title: "教師の振り返り発話を対象としたLLM研究プロジェクト", p4Body: "教師の振り返りテキストを対象に、データ整理・アノテーション・分析を行い、AI支援による省察分析の可能性を検討したプロジェクトです。", p4Type: "AI支援による省察分析", p4Contribution: "データ処理 / アノテーション / 分析", p4Evidence: "研究参加",
    p5Visual: "インクルーシブ教材設計", p5Cover: "インクルーシブ教材設計", p5Category: "包摂的な学習デザイン", p5Title: "高齢者向けスマートデバイス・デジタルリテラシー講座", p5Body: "高齢者がスマートデバイスをより安心、安全、自立的に利用できるよう支援するアクセシブルな講座です。", p5Type: "包摂的な学習デザイン", p5Contribution: "講座設計 / メディア設計 / ユーザーニーズ調査", p5Evidence: "学生科研プロジェクト結項証明",
    p6Visual: "論文フレームワーク", p6Cover: "論文フレームワーク", p6Category: "教育技術研究", p6Title: "卒業論文研究", p6Body: "教育工学におけるビッグコンセプトに基づく授業設計と学習転移に関する卒業研究です。理論的枠組み、授業設計、実証的分析を接続することを目指しました。", p6Type: "教育技術研究", p6Contribution: "個人卒業論文研究", p6Evidence: "公開用学術要約",
    caseSoon: "ケーススタディ追加予定", summarySoon: "研究概要追加予定", repoSoon: "リポジトリリンク追加予定", detailsSoon: "プロジェクト詳細追加予定", overviewSoon: "講座概要追加予定", abstractSoon: "要旨追加予定",
    awardsEyebrow: "受賞・資格", awardsTitle: "実績を通じて示す専門性。", awardsIntro: "教育コンテンツ、技術・デザイン実践、研究活動、語学能力に関する主な実績を整理しています。技術・デザイン系の実績を中核に、学業・語学に関する実績を補足的に掲載しています。", national: "国家級", provincial: "省級", universityLevel: "大学内", qualification: "資格", evidenceSoon: "証明資料追加予定", viewRedactedCertificate: "公開用証明書を見る", relatedProject: "関連プロジェクト", relatedField: "関連領域",
    groupTechnical: "技術・デザイン系の主要実績", groupTechnicalBody: "教育メディア、技術実践、研究活動を示す中核的な実績です。", groupAcademic: "学業・大学内表彰", groupAcademicBody: "継続的な学業成果を示す補足的な実績です。", groupLanguage: "語学資格・コミュニケーション実績", groupLanguageBody: "日本語・英語によるコミュニケーション能力を示す補足資料です。",
    a1Title: "全国二等賞", a1Org: "中国大学生コンピュータデザインコンテスト", a1Related: "生物趣味課堂", a2Title: "一等賞", a2Org: "未来教師 教育技能コンテスト", a2Related: "情報技術を活用した授業設計", a3Title: "二等賞", a3Org: "上海市大学生コンピュータ応用能力コンテスト", a3Related: "生物趣味課堂", a4Title: "修了証書", a4Org: "学生研究プロジェクト · 上海師範大学", a4Related: "高齢者向けスマートデバイス・デジタルリテラシー講座", a5Title: "優秀卒業生", a6Title: "専門一等奨学金", a7Title: "三等専門奨学金", a7Org: "上海師範大学 · 2021–2022、2022–2023", university: "上海師範大学", japaneseProficiency: "日本語能力試験", englishProficiency: "英語能力資格", jlptPassed: "合格", jlptDetails: "総合得点：115/180 · 言語知識 50 · 読解 25 · 聴解 40 · 受験日：2023年12月", toeflDetails: "Reading 18 · Listening 22 · Speaking 22 · Writing 20 · 受験日：2025年12月", languagePrivacy: "TOEFLおよびJLPTの原本画像は公開していません。必要に応じて提示可能です。", a8Title: "省級三等賞", a8Org: "全国大学生英語作文コンテスト", a9Title: "三等賞", a9Org: "「人民中国杯」国際日本語翻訳コンテスト",
    representativeEvidenceTitle: "公開用証明資料", representativeEvidenceBody: "公開用の証明書画像では個人情報をマスキングしています。必要に応じて原本を提示可能です。", evidenceProjectGroup: "プロジェクト関連エビデンス", evidenceAcademicGroup: "学業表彰", evidenceLanguageGroup: "語学・コミュニケーション", evidenceChinaDesign: "中国大学生コンピュータデザインコンテスト — 全国二等賞", evidenceShanghaiComputer: "上海市大学生コンピュータ応用能力コンテスト — 二等賞", evidenceElderlyPdf: "高齢者向けスマートデバイス・デジタルリテラシー講座 — 公開用要約PDF", viewPublicPdf: "公開用PDFを見る", evidenceStudentResearch: "学生研究プロジェクト結項証明書", evidenceOutstandingGraduate: "優秀卒業生", evidenceFirstScholarship: "専門一等奨学金", evidenceEnglishWriting: "全国大学生英語作文コンテスト — 省級三等賞", evidencePeoplesChina: "「人民中国杯」国際日本語翻訳コンテスト — 三等賞",
    privacyLabel: "プライバシーに関する注記：", privacyBody: "公開用の証明書画像では個人情報をマスキングしています。必要に応じて原本を提示可能です。",
    linksEyebrow: "出願資料", linksTitle: "審査資料への入口。", linksIntro: "学術審査のために整理した文書、コードリポジトリ、公開プロトタイプ、個人情報をマスキングしたエビデンス資料です。", cv: "履歴書", cvStatus: "公開用アカデミックCV", githubMaterials: "コードリポジトリと公開プロトタイプ", evidenceMaterials: "証明資料", evidenceMaterialsBody: "代表的な公開用証明書とエビデンス資料", portfolio: "ポートフォリオ", reserved: "追加予定", available: "公開中", codeRepos: "コードとリポジトリ", videoDemos: "映像デモ", certificates: "証明書",
    contactEyebrow: "連絡先", contactTitle: "仮想身体が人間の経験をどのように拡張するのかを探究したい。", contactBody: "VR拡張、身体化インタラクション、人間中心の没入型システムに関する大学院研究に取り組みたいと考えています。",
    footerPortfolio: "研究・デザイン ポートフォリオ", backTop: "ページ上部へ ↑", toast: "公開資料を追加予定です。"
  }
};

const header = document.querySelector(".site-header");
const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelector(".nav-links");
const toast = document.querySelector(".toast");
const backToTop = document.querySelector(".back-to-top");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const englishText = {};
const isIndexPage = /(^|\/)(index\.html)?$/.test(window.location.pathname);
const navigationEntry = performance.getEntriesByType("navigation")[0];
const isReload = navigationEntry?.type === "reload";

if ("scrollRestoration" in history) {
  history.scrollRestoration = "manual";
}

if (isIndexPage && isReload && window.location.hash) {
  history.replaceState(null, "", window.location.pathname + window.location.search);
}

window.addEventListener("load", () => {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const targetId = decodeURIComponent(window.location.hash.slice(1));
    const target = targetId ? document.getElementById(targetId) : null;
    const headerOffset = document.querySelector(".site-header")?.offsetHeight || 0;
    const top = target ? target.getBoundingClientRect().top + window.scrollY - headerOffset : 0;
    window.scrollTo({ top, left: 0, behavior: "auto" });
  }));
}, { once: true });

document.querySelectorAll("[data-i18n]").forEach((element) => {
  englishText[element.dataset.i18n] = element.textContent;
});
document.querySelector("#year").textContent = new Date().getFullYear();

function readSavedLanguage() {
  try {
    return localStorage.getItem("portfolio-language");
  } catch {
    return null;
  }
}

function saveLanguage(language) {
  try {
    localStorage.setItem("portfolio-language", language);
  } catch {
    // Language switching still works when storage is unavailable.
  }
}

function setLanguage(language) {
  const dictionary = language === "ja" ? translations.ja : englishText;
  document.documentElement.lang = language;
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    const text = dictionary[element.dataset.i18n];
    if (text) element.textContent = text;
  });
  document.querySelectorAll(".language-option").forEach((button) => {
    const active = button.dataset.language === language;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  saveLanguage(language);
}

function closeNavigation() {
  navToggle.setAttribute("aria-expanded", "false");
  navLinks.classList.remove("open");
}

document.querySelectorAll(".language-option").forEach((button) => {
  button.addEventListener("click", () => setLanguage(button.dataset.language));
});
navToggle.addEventListener("click", () => {
  const open = navToggle.getAttribute("aria-expanded") === "true";
  navToggle.setAttribute("aria-expanded", String(!open));
  navLinks.classList.toggle("open", !open);
});
navLinks.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeNavigation));
backToTop.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
});

function updateHeader() {
  header.classList.toggle("scrolled", window.scrollY > 12);
}
window.addEventListener("scroll", updateHeader, { passive: true });
updateHeader();

const revealElements = document.querySelectorAll(".reveal");
if (reduceMotion) {
  revealElements.forEach((element) => element.classList.add("visible"));
} else {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });
  revealElements.forEach((element) => revealObserver.observe(element));
}

const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      navLinks.querySelectorAll("a").forEach((link) => {
        link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`);
      });
    }
  });
}, { rootMargin: "-35% 0px -55%", threshold: 0 });
document.querySelectorAll("[data-nav-section]").forEach((section) => sectionObserver.observe(section));

let toastTimer;
document.querySelectorAll(".placeholder-link").forEach((button) => {
  button.addEventListener("click", () => {
    clearTimeout(toastTimer);
    toast.classList.add("visible");
    toastTimer = setTimeout(() => toast.classList.remove("visible"), 2400);
  });
});

document.querySelectorAll(".project-visual img").forEach((image) => {
  const showImage = () => image.classList.toggle("loaded", image.naturalWidth > 0);
  image.addEventListener("load", showImage);
  image.addEventListener("error", showImage);
  if (image.complete) showImage();
});

setLanguage(readSavedLanguage() === "ja" ? "ja" : "en");
