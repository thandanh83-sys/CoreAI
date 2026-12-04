import test from "node:test";
import assert from "node:assert/strict";
import { NonGenerativeTrainingExecutionSystem } from "../training-execution.js";

const runner = new NonGenerativeTrainingExecutionSystem({
  clock:() => new Date("2026-12-02T12:00:00.000Z")
});

function approvedDataset(id, extra = {}) {
  return {
    id,
    provenance:{source:"repository-owned synthetic test fixture",license:"CC0-1.0"},
    approval:{
      status:"approved",reviewer:"automated test fixture",approvedAt:"2026-12-02T00:00:00.000Z",
      privacyReviewed:true
    },
    ...extra
  };
}

function numericClassificationDataset(id) {
  const train = {features:[[-2],[-1],[1],[2]],labels:["left","left","right","right"]};
  const holdoutFeatures = [
    [-3.0],[-2.9],[-2.8],[-2.7],[-2.6],[-2.5],[-2.4],[-2.3],[-2.2],[-2.1],
    [2.1],[2.2],[2.3],[2.4],[2.5],[2.6],[2.7],[2.8],[2.9],[3.0]
  ];
  return approvedDataset(id,{
    train,
    holdout:{features:holdoutFeatures,labels:Array(10).fill("left").concat(Array(10).fill("right"))}
  });
}

test("runner executes Naive Bayes using fit(texts, labels) and held-out macro-F1", async()=>{
  const texts = ["book novel", "read story", "car engine", "drive road"];
  const labels = ["book","book","car","car"];
  const holdoutTexts = Array.from({length:20},(_,i)=>(i<10?"book novel page ":"car engine road ")+i);
  const result = await runner.run({
    targetId:"ai_system:naive-bayes-text-classifier",
    dataset:approvedDataset("nb-fixture",{
      train:{texts,labels},
      holdout:{texts:holdoutTexts,labels:Array(10).fill("book").concat(Array(10).fill("car"))}
    })
  });
  assert.equal(result.ok,true);
  assert.equal(result.executionType,"LOCAL_MODEL_FIT_AND_HELD_OUT_EVALUATION");
  assert.equal(result.heldOutCases,20);
  assert.equal(result.metric.name,"macro_f1");
  assert.equal(result.metric.candidate,1);
  assert.match(result.artifactFingerprint,/^[a-f0-9]{64}$/);
  assert.equal(result.artifactPersisted,false);
});

test("runner executes KNN and Decision Tree with their real fit APIs", async()=>{
  for (const targetId of ["knn-classifier","decision-tree-classifier"]) {
    const result = await runner.run({
      targetId,
      dataset:numericClassificationDataset(targetId),
      config:{knn:{nNeighbors:1},decisionTree:{maxDepth:3}}
    });
    assert.equal(result.ok,true);
    assert.equal(result.heldOutCases,20);
    assert.equal(result.metric.candidate,1);
    assert.match(result.artifactFingerprint,/^[a-f0-9]{64}$/);
  }
});

test("runner executes the native KNN + Decision Tree probability ensemble", async()=>{
  const result = await runner.run({
    targetId:"probability-averaging-ensemble",
    dataset:numericClassificationDataset("ensemble-fixture"),
    config:{ensemble:{knnOptions:{nNeighbors:1},decisionTreeOptions:{maxDepth:3}}}
  });
  assert.equal(result.ok,true);
  assert.equal(result.metric.name,"macro_f1");
  assert.equal(result.metric.candidate,1);
  assert.match(result.artifactFingerprint,/^[a-f0-9]{64}$/);
});

test("runner fits K-Means and evaluates holdout silhouette against seeded random baseline", async()=>{
  const train = {features:[[-10],[-9.5],[-9],[-8.5],[-8],[8],[8.5],[9],[9.5],[10]]};
  const holdout = {features:[
    [-12],[-11.8],[-11.6],[-11.4],[-11.2],[-11],[-10.8],[-10.6],[-10.4],[-10.2],
    [10.2],[10.4],[10.6],[10.8],[11],[11.2],[11.4],[11.6],[11.8],[12]
  ]};
  const result = await runner.run({
    targetId:"kmeans-clustering",
    dataset:approvedDataset("kmeans-fixture",{train,holdout}),
    config:{kmeans:{nClusters:2,seed:11}}
  });
  assert.equal(result.ok,true);
  assert.equal(result.metric.name,"silhouette_score");
  assert.ok(result.metric.candidate>0.9);
  assert.match(result.artifactFingerprint,/^[a-f0-9]{64}$/);
});

test("runner fits Collaborative Filtering and measures held-out NDCG@K", async()=>{
  const ratings = [
    {userId:"seed-a",itemId:"x",rating:5},{userId:"seed-a",itemId:"y",rating:1},
    {userId:"seed-a",itemId:"c",rating:5},{userId:"seed-a",itemId:"d",rating:1},
    {userId:"seed-b",itemId:"x",rating:1},{userId:"seed-b",itemId:"y",rating:5},
    {userId:"seed-b",itemId:"c",rating:1},{userId:"seed-b",itemId:"d",rating:5}
  ];
  const holdoutRatings = [];
  for(let index=0;index<20;index++){
    const groupA=index<10;
    const userId="user-"+index;
    ratings.push({userId,itemId:"x",rating:groupA?5:1});
    ratings.push({userId,itemId:"y",rating:groupA?1:5});
    holdoutRatings.push({userId,itemId:"c",rating:groupA?5:1});
    holdoutRatings.push({userId,itemId:"d",rating:groupA?1:5});
  }
  const result = await runner.run({
    targetId:"collaborative-filtering-recommender",
    dataset:approvedDataset("cf-fixture",{
      train:{ratings},
      holdout:{ratings:holdoutRatings}
    }),
    config:{positiveRatingThreshold:4,recommendationK:2}
  });
  assert.equal(result.ok,true);
  assert.equal(result.heldOutCases,40);
  assert.equal(result.relevantUsers,20);
  assert.equal(result.metric.name,"ndcg_at_k");
  assert.ok(Number.isFinite(result.metric.candidate));
  assert.match(result.artifactFingerprint,/^[a-f0-9]{64}$/);
});

test("runner trains Q-Learning only inside a declared simulation", async()=>{
  const result = await runner.run({
    targetId:"q-learning-agent",
    dataset:approvedDataset("q-fixture",{
      actions:["good","bad"],
      train:{seeds:Array.from({length:80},(_,i)=>i+1)},
      holdout:{seeds:Array.from({length:20},(_,i)=>100+i)}
    }),
    config:{episodes:80,maxStepsPerEpisode:2,seed:19},
    environmentFactory:async()=>({
      simulation:true,
      reset:async()=>({state:"start"}),
      step:async action=>({nextState:"terminal",reward:action==="good"?1:-1,terminated:true})
    })
  });
  assert.equal(result.ok,true);
  assert.equal(result.executionType,"TABULAR_Q_LEARNING_SIMULATION");
  assert.equal(result.trainingPerformed,true);
  assert.equal(result.artifactKind,"q_table_state");
  assert.match(result.artifactFingerprint,/^[a-f0-9]{64}$/);
  assert.equal(result.modelWeightsModified,false);
});

test("runner regression-evaluates all game-content fixtures without pretending to train weights", async()=>{
  const cases=Array.from({length:20},(_,index)=>({
    kind:"plants",
    entityId:"test-plant-"+index,
    value:{name:"Test Plant "+index,cost:50,hp:300,type:"producer",abilities:{}},
    expectedErrors:[]
  }));
  const result=await runner.run({
    targetId:"game-content-validator",
    dataset:approvedDataset("game-fixture",{
      holdout:{cases},
      baselineMetrics:{fixture_pass_rate:0.9}
    })
  });
  assert.equal(result.ok,true);
  assert.equal(result.trainingPerformed,false);
  assert.equal(result.metric.candidate,1);
  assert.equal(result.artifactKind,"deterministic_code_no_model_artifact");
  assert.equal(result.artifactFingerprint,null);
});

test("runner regression-evaluates Vietnamese poetry surface-analysis fixtures", async()=>{
  const cases=Array.from({length:20},()=>({
    text:"Bầu ơi thương lấy bí cùng",
    expected:{valid:true,coreLine:"Bầu ơi thương lấy bí cùng"}
  }));
  const result=await runner.run({
    targetId:"vietnamese-poetry-surface-analyzer",
    dataset:approvedDataset("poetry-fixture",{
      holdout:{cases},
      baselineMetrics:{fixture_pass_rate:0.9}
    })
  });
  assert.equal(result.ok,true);
  assert.equal(result.trainingPerformed,false);
  assert.equal(result.metric.candidate,1);
});

test("training runner rejects unapproved data, leaking splits and non-algorithmic AI targets",async()=>{
  await assert.rejects(()=>runner.run({
    targetId:"knn-classifier",
    dataset:{id:"unapproved",provenance:{source:"x",license:"CC0-1.0"},train:{features:[],labels:[]},holdout:{features:[],labels:[]}}
  }),/Training blocked/);
  const leaking=numericClassificationDataset("leak");
  leaking.holdout.features[0]=leaking.train.features[0];
  await assert.rejects(()=>runner.run({targetId:"knn-classifier",dataset:leaking}),/Data leakage detected/);
  const agent=await runner.run({targetId:"agent:research-analyst",dataset:approvedDataset("agent-eval")});
  assert.equal(agent.status,"TRAINING_TARGET_NOT_SUPPORTED_BY_ALGORITHMIC_RUNNER");
});
