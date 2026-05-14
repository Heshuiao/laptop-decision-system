import React from "react";
import {
  getAveragedEstimations,
  getClosenessCoefficient,
  getIdealSolutions,
  getIdealSolutionsDistance,
  getNormalizedEstimations,
  getRankAlternatives,
  getWeightedNormalizedEstimations,
  groupEstimations,
} from "../../utils/fuzzyTOPSISUtils";

const linguisticTerms = [
  { label: "很低", shortLabel: "VL", normalizedConfines: [1, 1, 3] },
  { label: "较低", shortLabel: "L", normalizedConfines: [1, 3, 5] },
  { label: "中等", shortLabel: "M", normalizedConfines: [3, 5, 7] },
  { label: "较高", shortLabel: "H", normalizedConfines: [5, 7, 9] },
  { label: "很高", shortLabel: "VH", normalizedConfines: [7, 9, 9] },
];

const criteria = [
  { id: 1, key: "budget", name: "预算匹配", note: "越接近预算范围评分越高" },
  { id: 2, key: "performance", name: "性能表现", note: "CPU、显卡、内存综合表现" },
  { id: 3, key: "battery", name: "续航能力", note: "课堂、自习和外出使用时长" },
  { id: 4, key: "portability", name: "便携程度", note: "重量、厚度和携带压力" },
  { id: 5, key: "screen", name: "屏幕体验", note: "分辨率、色彩和观感" },
  { id: 6, key: "service", name: "售后可靠性", note: "品牌口碑和维修便利性" },
];

const laptops = [
  {
    id: 1,
    name: "联想小新 Pro 14",
    tag: "均衡轻薄本，适合学习和日常办公",
    price: "约 5200 元",
    priceValue: 5200,
    ratings: [2, 4, 4, 3, 3],
  },
  {
    id: 2,
    name: "惠普战 66",
    tag: "商务耐用型，适合文档和网课",
    price: "约 4300 元",
    priceValue: 4300,
    ratings: [1, 3, 3, 2, 4],
  },
  {
    id: 3,
    name: "MacBook Air M2",
    tag: "续航和便携优秀，适合文科和设计入门",
    price: "约 6500 元",
    priceValue: 6500,
    ratings: [2, 4, 4, 4, 3],
  },
  {
    id: 4,
    name: "ThinkBook 14+",
    tag: "接口丰富，适合经常外接设备的同学",
    price: "约 5600 元",
    priceValue: 5600,
    ratings: [2, 3, 3, 3, 4],
  },
  {
    id: 5,
    name: "华硕无畏 Pro 15",
    tag: "屏幕表现好，适合影音和轻度创作",
    price: "约 6000 元",
    priceValue: 6000,
    ratings: [2, 3, 2, 4, 2],
  },
  {
    id: 6,
    name: "联想拯救者 R7000",
    tag: "性能释放强，适合游戏和工程软件",
    price: "约 7200 元",
    priceValue: 7200,
    ratings: [4, 1, 0, 3, 3],
  },
];

const budgetOptions = [
  { id: "4500", name: "4500 元以内", max: 4500 },
  { id: "6000", name: "6000 元以内", max: 6000 },
  { id: "8000", name: "8000 元以内", max: 8000 },
  { id: "open", name: "预算较宽松", max: null },
];

const preferenceProfiles = [
  {
    id: "balanced",
    name: "综合推荐",
    description: "价格、性能和续航都比较重要，适合大多数同学。",
    weights: [3, 3, 3, 2, 2, 2],
  },
  {
    id: "study",
    name: "学习便携",
    description: "更看重续航、便携和售后，适合经常带电脑去教室的人。",
    weights: [3, 2, 4, 4, 2, 3],
  },
  {
    id: "performance",
    name: "性能优先",
    description: "更看重运行大型软件和游戏时的性能表现。",
    weights: [0, 4, 0, 0, 0, 0],
  },
];

function getBudgetRating(priceValue, budget) {
  if (!budget.max) {
    return 3;
  }

  const ratio = priceValue / budget.max;
  if (ratio <= 0.9) {
    return 4;
  }
  if (ratio <= 1) {
    return 3;
  }
  if (ratio <= 1.15) {
    return 2;
  }
  if (ratio <= 1.35) {
    return 1;
  }
  return 0;
}

function buildCriteriaEstimations(weights) {
  return criteria.reduce((estimations, item, index) => {
    estimations[`e1-c${item.id}`] = {
      linguisticTermId: weights[index],
      criteria: item.id,
      expertId: 1,
    };
    return estimations;
  }, {});
}

function buildLaptopEstimations(budget) {
  return laptops.reduce((estimations, laptop) => {
    const ratings = [getBudgetRating(laptop.priceValue, budget), ...laptop.ratings];
    criteria.forEach((item, index) => {
      estimations[`e1-a${laptop.id}-c${item.id}`] = {
        linguisticTermId: ratings[index],
        alternative: laptop.id,
        criteria: item.id,
        expertId: 1,
      };
    });
    return estimations;
  }, {});
}

function runDecision(profile, budget) {
  const criteriaEstimations = buildCriteriaEstimations(profile.weights);
  const laptopEstimations = buildLaptopEstimations(budget);

  const criteriaAveragedEstimations = getAveragedEstimations(
    groupEstimations(criteriaEstimations, "criteria"),
    linguisticTerms,
    1
  );
  const laptopAveragedEstimations = getAveragedEstimations(
    groupEstimations(laptopEstimations, "alternatives"),
    linguisticTerms,
    1
  );
  const optimization = criteria.reduce((result, item) => {
    result[`c${item.id}`] = "Max";
    return result;
  }, {});
  const normalizedEstimations = getNormalizedEstimations(
    laptopAveragedEstimations,
    optimization
  );
  const weightedEstimations = getWeightedNormalizedEstimations(
    normalizedEstimations,
    criteriaAveragedEstimations
  );
  const idealSolutions = getIdealSolutions(weightedEstimations);
  const idealSolutionsDistance = getIdealSolutionsDistance(
    idealSolutions,
    weightedEstimations
  );
  const closenessCoefficient = getClosenessCoefficient(idealSolutionsDistance);
  const rankedAlternatives = getRankAlternatives(closenessCoefficient);

  return rankedAlternatives.map(([alternativeIndex, score], rankIndex) => {
    const laptop = laptops[Number(alternativeIndex)];
    return {
      ...laptop,
      rank: rankIndex + 1,
      score,
      percentage: Math.round(score * 1000) / 10,
    };
  });
}

function termName(termIndex) {
  return linguisticTerms[termIndex].label;
}

export default function Dashboard() {
  const [activeProfileId, setActiveProfileId] = React.useState("balanced");
  const [activeBudgetId, setActiveBudgetId] = React.useState("6000");
  const activeProfile = preferenceProfiles.find(
    (profile) => profile.id === activeProfileId
  );
  const activeBudget = budgetOptions.find(
    (budget) => budget.id === activeBudgetId
  );
  const results = React.useMemo(
    () => runDecision(activeProfile, activeBudget),
    [activeProfile, activeBudget]
  );
  const bestLaptop = results[0];

  return (
    <main className="app-shell">
      <section className="hero-section">
        <div>
          <p className="eyebrow">智能决策课程小组作业</p>
          <h1>大学生笔记本电脑智能选购系统</h1>
          <p className="hero-copy">
            系统把候选电脑、预算、评价指标和用户偏好转化为模糊评价，再使用
            Fuzzy TOPSIS 方法计算每台电脑与理想方案的接近程度，最后给出推荐排序。
          </p>
        </div>
        <div className="recommend-panel">
          <span>当前最推荐</span>
          <strong>{bestLaptop.name}</strong>
          <p>{bestLaptop.tag}</p>
          <div className="score-pill">综合贴近度 {bestLaptop.percentage}%</div>
        </div>
      </section>

      <section className="section-band">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Step 1</p>
            <h2>选择你的购机条件</h2>
          </div>
          <p>
            预算会影响电脑的预算匹配度，偏好会影响各指标权重，系统会重新计算排序。
          </p>
        </div>
        <div className="control-group">
          <h3>预算范围</h3>
          <div className="budget-grid">
            {budgetOptions.map((budget) => (
              <button
                className={
                  budget.id === activeBudgetId
                    ? "budget-button active"
                    : "budget-button"
                }
                key={budget.id}
                onClick={() => setActiveBudgetId(budget.id)}
                type="button"
              >
                {budget.name}
              </button>
            ))}
          </div>
        </div>
        <div className="control-group">
          <h3>使用偏好</h3>
        <div className="profile-grid">
          {preferenceProfiles.map((profile) => (
            <button
              className={
                profile.id === activeProfileId
                  ? "profile-card active"
                  : "profile-card"
              }
              key={profile.id}
              onClick={() => setActiveProfileId(profile.id)}
              type="button"
            >
              <span>{profile.name}</span>
              <p>{profile.description}</p>
            </button>
          ))}
        </div>
        </div>
      </section>

      <section className="section-band two-column">
        <div>
          <div className="section-heading compact">
            <div>
              <p className="eyebrow">Step 2</p>
              <h2>备选电脑型号</h2>
            </div>
          </div>
          <div className="laptop-list">
            {laptops.map((laptop) => (
              <article className="laptop-card" key={laptop.id}>
                <div>
                  <h3>{laptop.name}</h3>
                  <p>{laptop.tag}</p>
                </div>
                <span>{laptop.price}</span>
              </article>
            ))}
          </div>
        </div>

        <div>
          <div className="section-heading compact">
            <div>
              <p className="eyebrow">Step 3</p>
              <h2>评价指标和权重</h2>
            </div>
          </div>
          <div className="criteria-list">
            {criteria.map((item, index) => (
              <div className="criteria-row" key={item.key}>
                <div>
                  <strong>{item.name}</strong>
                  <p>{item.note}</p>
                </div>
                <span>{termName(activeProfile.weights[index])}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-band">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Step 4</p>
            <h2>电脑评分矩阵</h2>
          </div>
          <p>评分使用“很低、较低、中等、较高、很高”这 5 个模糊语言值，价格和评分为课程演示数据。</p>
        </div>
        <div className="matrix-wrap">
          <table className="decision-table">
            <thead>
              <tr>
                <th>电脑方案</th>
                {criteria.map((item) => (
                  <th key={item.key}>{item.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {laptops.map((laptop) => (
                <tr key={laptop.id}>
                  <td>{laptop.name}</td>
                  {[getBudgetRating(laptop.priceValue, activeBudget), ...laptop.ratings].map((rating, index) => (
                    <td key={`${laptop.id}-${criteria[index].key}`}>
                      {termName(rating)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section-band">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Result</p>
            <h2>智能决策结果</h2>
          </div>
          <p>
            贴近度越高，说明该电脑越接近“理想电脑”，排序越靠前。
          </p>
        </div>
        <div className="result-grid">
          {results.map((item) => (
            <article className="result-card" key={item.id}>
              <div className="rank-badge">第 {item.rank} 名</div>
              <h3>{item.name}</h3>
              <p>{item.tag}</p>
              <div className="score-bar">
                <span style={{ width: `${item.percentage}%` }} />
              </div>
              <strong>{item.percentage}%</strong>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
