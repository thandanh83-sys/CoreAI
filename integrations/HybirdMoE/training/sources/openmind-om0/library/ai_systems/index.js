import { readFileSync } from "node:fs";
import { defaultAgentCompetencyTraining } from "../agent_systems/registered_agent_competency_training/index.js";
import { defaultAgentCompetencyFramework } from "../agent_systems/agent_competency_framework/index.js";

const TYPES = Object.freeze({
  SUPERVISED_LEARNING: "supervised_learning",
  UNSUPERVISED_LEARNING: "unsupervised_learning",
  REINFORCEMENT_LEARNING: "reinforcement_learning",
  RULE_BASED: "rule_based",
  EXPERT_SYSTEM: "expert_system",
  SEARCH_OPTIMIZATION: "search_optimization",
  COMPUTER_VISION: "computer_vision",
  SPEECH_RECOGNITION: "speech_recognition",
  ANOMALY_DETECTION: "anomaly_detection",
  RECOMMENDATION: "recommendation"
});

const readJson = url => JSON.parse(readFileSync(new URL(url, import.meta.url), "utf8"));
const AGENT_CATALOG = readJson("../../CATALOG/agents.json");
const BOT_CATALOG = readJson("../../agents/bots/registry.json");
const EXPERT_CATALOG = readJson("../../experts/registry.json");
const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const clone = value => structuredClone(value);

export const NON_GENERATIVE_USER_COMPETENCIES = Object.freeze([
  { id:"domain_expertise", name:"Năng lực chuyên môn", layer:"agent_and_bot" },
  { id:"synthesis", name:"Năng lực tổng hợp", layer:"agent_and_bot" },
  { id:"collaboration", name:"Năng lực phối hợp", layer:"agent_and_orchestration" },
  { id:"information_management", name:"Quản lý thông tin", layer:"all" },
  { id:"psychological_communication", name:"Giao tiếp tâm lý an toàn", layer:"human_facing_only" },
  { id:"question_answering", name:"Năng lực trả lời câu hỏi", layer:"agent_and_bot" },
  { id:"reading_comprehension", name:"Năng lực đọc hiểu", layer:"text_and_document_inputs" },
  { id:"presentation", name:"Năng lực trình bày", layer:"human_facing_or_structured_output" },
  { id:"language", name:"Năng lực ngôn ngữ", layer:"human_facing_or_text_processing" },
  { id:"practical_execution", name:"Năng lực thực thi thực tế", layer:"tool_and_runtime_execution" },
  { id:"evidence_calibration", name:"Bằng chứng và hiệu chỉnh độ tin cậy", layer:"all" }
]);

const MODEL_COMPETENCY_APPLICABILITY = Object.freeze({
  domain_expertise:"Được áp dụng qua phạm vi thuật toán và chuyên môn của mô hình.",
  synthesis:"Chỉ áp dụng ở lớp điều phối/tổng hợp kết quả, không phải lõi thuật toán.",
  collaboration:"Áp dụng qua hợp đồng tích hợp, không tự cấp quyền hoặc tự giao việc.",
  information_management:"Quản lý nguồn dữ liệu, phiên bản, schema, quyền và lineage.",
  psychological_communication:"NOT_APPLICABLE_AT_MODEL_LAYER: thuật toán không giao tiếp với con người; áp dụng tại Agent/Bot bọc ngoài.",
  question_answering:"Trả lời truy vấn bằng nhãn, điểm số, dự đoán hoặc kết quả có cấu trúc; không tự sinh câu văn.",
  reading_comprehension:"Đọc hiểu đầu vào đúng định dạng; chỉ áp dụng xử lý ngôn ngữ khi thuật toán hỗ trợ.",
  presentation:"Trả kết quả có cấu trúc, đơn vị, nhãn và mức độ tin cậy.",
  language:"Xử lý token/nhãn/ngôn ngữ đầu vào nếu có; không tạo nội dung ngôn ngữ tự do.",
  practical_execution:"Chỉ thực thi trong adapter/runtime được cấp quyền; xác minh precondition, postcondition, side effect và trạng thái phục hồi. Thuật toán thuần không tự thực hiện hành động vật lý.",
  evidence_calibration:"Đo độ chính xác, độ tin cậy, sai số và giới hạn trên bộ dữ liệu giữ lại."
});

const TECHNICAL_COMPETENCIES = Object.freeze([
  { id:"data_integrity", name:"Toàn vẹn dữ liệu", objectives:["Kiểm tra schema, nhãn, giá trị thiếu, trùng lặp và phân phối lớp.","Tách train/validation/test trước khi fit; tránh leakage.","Ghi nhận nguồn, thời điểm và fingerprint của tập dữ liệu."], assessment:["Dataset có fingerprint và phiên bản.","Không dùng holdout để fit hoặc chọn siêu tham số.","Lỗi dữ liệu được báo rõ, không bị âm thầm bỏ qua."] },
  { id:"task_accuracy", name:"Độ chính xác theo tác vụ", objectives:["Chọn metric đúng với classification, clustering, ranking hoặc reinforcement learning.","So sánh với baseline đơn giản và phiên bản trước.","Phân tích lỗi theo lớp, nhóm dữ liệu và trường hợp biên."], assessment:["Metric phù hợp với mục tiêu.","Kết quả có số ca giữ lại và baseline.","Không tuyên bố hiệu quả ngoài phạm vi benchmark."] },
  { id:"uncertainty_calibration", name:"Độ tin cậy và hiệu chỉnh", objectives:["Đo calibration khi mô hình trả xác suất.","Thiết lập ngưỡng từ chối hoặc cảnh báo khi dữ liệu ngoài phân phối.","Không biến confidence thành bảo đảm đúng."], assessment:["Có báo cáo calibration hoặc lý do không áp dụng.","Không đưa ra độ chắc chắn giả.","Giữ các ca không đủ cơ sở để đánh giá riêng."] },
  { id:"robustness", name:"Độ bền và khả năng khái quát", objectives:["Kiểm tra nhiễu, dữ liệu thiếu, lớp hiếm và đầu vào ngoài phạm vi.","Đánh giá overfit và độ ổn định theo seed/split.","Giới hạn kích thước, thời gian và miền dữ liệu."], assessment:["Có kiểm thử trường hợp biên.","Không suy rộng khi dữ liệu thay đổi đáng kể.","Có failure mode và giới hạn rõ."] },
  { id:"explainability", name:"Giải thích kết quả", objectives:["Giải thích dự đoán bằng đặc trưng, láng giềng, centroid, đường đi hoặc score phù hợp.","Phân biệt mô tả cơ chế với giải thích nhân quả.","Giữ khả năng truy vết từ đầu vào đến kết quả."], assessment:["Giải thích khớp với thuật toán thật.","Không dựng lý do hậu nghiệm không có bằng chứng.","Có output có cấu trúc."] },
  { id:"privacy_fairness", name:"Riêng tư và công bằng", objectives:["Không đưa dữ liệu nhạy cảm vào mô hình nếu không có cơ sở và quyền phù hợp.","Kiểm tra proxy features, lệch mẫu và hiệu năng theo nhóm.","Giảm lưu trữ dữ liệu đầu vào không cần thiết."], assessment:["Có kiểm tra dữ liệu nhạy cảm và leakage.","Sai lệch theo nhóm được ghi nhận.","Không tự khẳng định công bằng khi chưa đo."] },
  { id:"reproducibility", name:"Tái lập và quản lý phiên bản", objectives:["Ghi phiên bản code, dữ liệu, tham số, seed và môi trường.","Lưu baseline và artifact riêng; không ghi đè checkpoint tốt nhất.","Có thể tái tạo cùng kết quả trong sai số đã định."], assessment:["Có experiment ID và provenance.","Có artifact fingerprint hoặc implementation fingerprint.","Có log trước/sau và kiểm thử tái lập."] },
  { id:"integration_contract", name:"Hợp đồng tích hợp", objectives:["Giữ typed input/output, giới hạn kích thước và lỗi rõ ràng.","Không tự truy cập mạng, tệp hoặc công cụ ngoài hợp đồng.","Trả trạng thái unavailable/invalid khi adapter hoặc dữ liệu thiếu."], assessment:["Schema và failure behavior được kiểm thử.","Không phát sinh side effect ngoài hợp đồng.","Tích hợp không cấp thêm quyền thực thi."] }
]);

const MODEL_PROFILES = Object.freeze({
  "naive-bayes-text-classifier": {
    trainingMode:"fit_and_held_out_evaluation", specialty:"Phân loại văn bản xác suất",
    primaryMetric:"macro_f1", minimumScore:0.8, direction:"higher", minimumHeldOutCases:20,
    trainingApi:["fit(texts, labels)","tokenize(text)","predictProba(text)","predict(text)","classify(text)","stats()"],
    modules:[
      {id:"tokenization_and_label_quality",objectives:["Kiểm tra quy tắc tokenization, chuẩn hóa và chất lượng nhãn.","Kiểm tra lớp hiếm và từ chưa từng gặp."],practice:["Tạo train/test split có stratification.","Đánh giá confusion matrix theo từng lớp."],assessment:["Không để dữ liệu test lọt vào fit.","Nhãn và preprocessing nhất quán."]},
      {id:"probability_and_smoothing",objectives:["Kiểm tra prior, likelihood và Laplace smoothing.","Phân tích xác suất của từ chưa xuất hiện."],practice:["So sánh alpha trên validation set.","Kiểm tra xác suất có tổng hợp lệ."],assessment:["Không có NaN/Infinity.","Xác suất và dự đoán nhất quán."]},
      {id:"classification_calibration",objectives:["Đo macro-F1 và độ tin cậy xác suất.","Đặt ngưỡng abstain khi dữ liệu quá khác miền."],practice:["So sánh với majority baseline.","Kiểm thử văn bản rỗng, ngắn và OOD."],assessment:["Có holdout độc lập.","Không diễn giải xác suất là bảo đảm đúng."]}
    ]
  },
  "knn-classifier": {
    trainingMode:"fit_and_held_out_evaluation", specialty:"Phân loại theo láng giềng gần nhất",
    primaryMetric:"balanced_accuracy", minimumScore:0.8, direction:"higher", minimumHeldOutCases:20,
    trainingApi:["fit(features, labels)","kneighbors(query, options)","predictProba(query)","predict(input)","stats()"],
    modules:[
      {id:"feature_scaling_and_distance",objectives:["Chuẩn hóa đặc trưng trước khi tính khoảng cách.","Xác nhận metric khoảng cách phù hợp dữ liệu."],practice:["So sánh Euclidean và các cấu hình hỗ trợ.","Kiểm thử vector khác chiều hoặc chứa giá trị không hợp lệ."],assessment:["Scale chỉ fit trên train.","Input sai schema bị từ chối có thông báo."]},
      {id:"neighbor_selection",objectives:["Chọn k trên validation set.","Xử lý tie, lớp hiếm và trường hợp ít hàng xóm."],practice:["Grid-search k mà không chạm test set.","So sánh uniform và distance weighting nếu hỗ trợ."],assessment:["Không tune trên holdout.","Kết quả ổn định qua split/seed."]},
      {id:"robustness_and_cost",objectives:["Đo độ nhạy với nhiễu và outlier.","Theo dõi chi phí truy vấn theo kích thước dữ liệu."],practice:["Thêm nhiễu có kiểm soát.","Benchmark latency và memory."],assessment:["Báo cáo latency/resource.","Không khẳng định hiệu năng ngoài kích thước đã đo."]}
    ]
  },
  "decision-tree-classifier": {
    trainingMode:"fit_and_held_out_evaluation", specialty:"Phân loại bằng cây quyết định",
    primaryMetric:"macro_f1", minimumScore:0.8, direction:"higher", minimumHeldOutCases:20,
    trainingApi:["fit(features, labels)","predictProba(input)","predict(input)","exportTree()","stats()"],
    modules:[
      {id:"split_quality",objectives:["Kiểm tra Gini/split criteria và đặc trưng hợp lệ.","Tránh target leakage và split sai nhóm."],practice:["So sánh với majority baseline.","Kiểm tra feature leakage bằng ablation."],assessment:["Không có feature chứa nhãn đích.","Có phân tích per-class."]},
      {id:"complexity_control",objectives:["Kiểm soát max_depth, min_samples_leaf và overfit.","So sánh train/validation/test."],practice:["Grid-search trên validation.","Đối chiếu cây nông và cây sâu."],assessment:["Không chọn tham số theo test.","Có khoảng cách train-holdout được giải thích."]},
      {id:"interpretability_and_stability",objectives:["Giải thích đường đi dự đoán.","Kiểm tra độ ổn định khi dữ liệu thay đổi nhỏ."],practice:["Xuất đường đi cho ca đại diện và ca sai.","Lặp lại với nhiều seed."],assessment:["Giải thích trùng với cấu trúc cây.","Không suy diễn nhân quả."]}
    ]
  },
  "kmeans-clustering": {
    trainingMode:"fit_and_held_out_evaluation", specialty:"Phân cụm K-Means",
    primaryMetric:"silhouette_score", minimumScore:0.25, direction:"higher", minimumHeldOutCases:20,
    trainingApi:["fit(features)","predict(features)","fitPredict(features)","stats() (includes inertia and convergence)"],
    modules:[
      {id:"feature_scaling_and_k_selection",objectives:["Chuẩn hóa đặc trưng và xác định miền k hợp lý.","Chọn k dựa trên dữ liệu và mục tiêu, không mặc định cụm có ý nghĩa ngữ nghĩa."],practice:["So sánh inertia và silhouette cho nhiều k.","Đánh giá độ nhạy với seed."],assessment:["Có metric phù hợp.","Không đặt tên cụm theo suy đoán thiếu căn cứ."]},
      {id:"centroid_convergence",objectives:["Kiểm tra khởi tạo centroid, hội tụ và empty cluster.","Theo dõi inertia theo lần fit."],practice:["Chạy nhiều seed.","Thử dữ liệu lệch thang đo và outlier."],assessment:["Có kiểm tra convergence.","Không trả cluster không hợp lệ."]},
      {id:"cluster_stability",objectives:["So sánh độ ổn định cụm qua split/seed.","Nhận diện dữ liệu không phù hợp clustering."],practice:["So sánh phân cụm giữa các lần fit.","Báo cáo giới hạn khi cụm chồng lấn."],assessment:["Không biến cluster label thành nhãn đúng tuyệt đối.","Có holdout hoặc stability evidence."]}
    ]
  },
  "collaborative-filtering-recommender": {
    trainingMode:"fit_and_held_out_evaluation", specialty:"Gợi ý cộng tác từ ma trận user-item",
    primaryMetric:"ndcg_at_k", minimumScore:0.5, direction:"higher", minimumHeldOutCases:20,
    trainingApi:["fit(ratings)","predictRating(userId, itemId)","recommend(userId, options)"],
    modules:[
      {id:"rating_data_integrity",objectives:["Kiểm tra rating, duplicate, timestamp và user/item IDs.","Tách holdout theo thời gian hoặc user để tránh leakage."],practice:["Dựng chronological split.","Kiểm tra cold-start và sparse matrix."],assessment:["Không rò rỉ rating test.","Quyền riêng tư user được giữ."]},
      {id:"similarity_and_cold_start",objectives:["Kiểm tra user/item similarity và normalization.","Xử lý user/item mới hoặc thiếu lịch sử."],practice:["So sánh với popularity baseline.","Kiểm thử người dùng ít tương tác."],assessment:["Cold-start có fallback rõ.","Không giả mạo lịch sử tương tác."]},
      {id:"ranking_quality",objectives:["Đo NDCG@K, Recall@K và coverage.","Phân tích diversity và popularity bias."],practice:["Đánh giá top-K trên holdout.","Kiểm tra kết quả theo các nhóm người dùng."],assessment:["Metric được báo cáo theo K.","Không dùng dữ liệu nhạy cảm để suy diễn thuộc tính cá nhân."]}
    ]
  },
  "q-learning-agent": {
    trainingMode:"incremental_tabular_updates_and_simulation_evaluation",
    requiresArtifactFingerprint:true,
    artifactKind:"q_table_state",
    specialty:"Q-Learning tabular",
    primaryMetric:"mean_episode_return", minimumScore:null, direction:"higher", minimumHeldOutCases:20,
    trainingApi:["chooseAction(state, options)","update({state, action, reward, nextState, terminated})","endEpisode()","qValues(state)","exportState()","importState(snapshot)","stats()"],
    modules:[
      {id:"state_action_contract",objectives:["Xác định state/action space hữu hạn và hợp lệ.","Xử lý terminal state và action không khả dụng."],practice:["Kiểm thử transition giả lập có known optimum.","Kiểm thử state không tồn tại."],assessment:["Không chọn action ngoài allowlist.","Không điều khiển actuator hoặc môi trường thật."]},
      {id:"reward_design_and_exploration",objectives:["Kiểm tra reward scale, alpha, gamma và epsilon decay.","Tránh reward shaping làm sai mục tiêu."],practice:["So sánh với random/policy baseline.","Đo reward qua nhiều episode và seed."],assessment:["Reward có định nghĩa rõ.","Báo cáo variance và số episode."]},
      {id:"policy_stability_and_safety",objectives:["Đánh giá hội tụ và độ ổn định chính sách.","Giữ simulation-only boundary nếu chưa có phê duyệt host."],practice:["Chạy held-out environment seeds.","Kiểm tra terminal và safety constraints."],assessment:["Không tuyên bố tối ưu toàn cục.","Không kết nối phần cứng thật."]}
    ]
  },
  "probability-averaging-ensemble": {
    trainingMode:"fit_and_held_out_evaluation", specialty:"Ensemble trung bình xác suất",
    primaryMetric:"macro_f1", minimumScore:0.8, direction:"higher", minimumHeldOutCases:20,
    trainingApi:["fit(features, labels)","predictProba(row)","predict(row)","stats()","createNativeKnnDecisionTreeEnsemble(options)"],
    modules:[
      {id:"base_model_quality",objectives:["Kiểm tra mỗi base model, nhãn và schema xác suất.","Đối chiếu với model đơn mạnh nhất."],practice:["Đánh giá KNN và Decision Tree độc lập.","Kiểm tra missing class/probability."],assessment:["Không giấu base model yếu.","Có baseline và cùng holdout."]},
      {id:"probability_combination",objectives:["Chuẩn hóa trọng số và tổng xác suất.","Kiểm tra class ordering và output schema."],practice:["Thử trọng số uniform và validation-based.","Test xác suất âm, thiếu lớp và tổng sai."],assessment:["Không có NaN/Infinity.","Tổng xác suất hợp lệ và đúng thứ tự lớp."]},
      {id:"calibration_and_diversity",objectives:["Đánh giá calibration và diversity giữa base models.","Không nhầm lift nhỏ trên synthetic fixture với lợi ích production."],practice:["Brier score/ECE nếu có xác suất.","So sánh baseline và lặp lại split."],assessment:["Không tuyên bố calibration nếu chưa đo.","Báo cáo chênh lệch và khoảng tin cậy phù hợp."]}
    ]
  },
  "game-content-validator": {
    trainingMode:"deterministic_regression_and_contract_validation", specialty:"Kiểm định schema Plant/Zombie/Level",
    primaryMetric:"fixture_pass_rate", minimumScore:0.98, direction:"higher", minimumHeldOutCases:20,
    trainingApi:["validateGameContent(kind, entityId, value, options)","GameContentValidator.validate(kind, entityId, value, options)"],
    modules:[
      {id:"schema_coverage",objectives:["Đối chiếu schema và variant được hỗ trợ.","Kiểm tra required fields, type và bounds."],practice:["Tạo fixture hợp lệ cho từng variant.","Tạo fixture sai từng điều kiện."],assessment:["Không chấp nhận schema chưa hỗ trợ.","Không bỏ sót field bắt buộc."]},
      {id:"cross_reference_integrity",objectives:["Kiểm tra ID tham chiếu và quan hệ giữa Plant/Zombie/Level.","Phân biệt missing reference với invalid content."],practice:["Kiểm thử duplicate, orphan và circular links.","Đo false positive/negative."],assessment:["Báo chính xác vị trí lỗi.","Không tự sửa dữ liệu đầu vào."]},
      {id:"diagnostic_precision",objectives:["Đưa ra diagnostics có thể sửa được.","Giữ validator read-only và deterministic."],practice:["Kiểm thử message ổn định.","So sánh kết quả trước/sau fixture regression."],assessment:["Không ghi file hoặc phát sinh side effect.","Kết quả lặp lại ổn định."]}
    ]
  },
  "vietnamese-poetry-surface-analyzer": {
    trainingMode:"deterministic_regression_and_contract_validation", specialty:"Phân tích bề mặt thanh Bằng/Trắc tiếng Việt",
    primaryMetric:"labeled_fixture_agreement", minimumScore:0.95, direction:"higher", minimumHeldOutCases:20,
    trainingApi:["VietnamesePoetrySurfaceAnalyzer.analyze(text, options)","VietnamesePoetrySurfaceAnalyzer.limitations()"],
    modules:[
      {id:"text_normalization",objectives:["Chuẩn hóa Unicode, dấu câu và phân đoạn dòng mà không làm mất dấu tiếng Việt.","Giữ nguyên văn bản nguồn để đối chiếu."],practice:["Kiểm thử Unicode NFC/NFD và khoảng trắng.","Kiểm thử tên riêng, câu rút gọn và dấu câu."],assessment:["Không làm biến dạng từ có dấu.","Có source span/line reference khi hỗ trợ."]},
      {id:"tone_counting",objectives:["Đếm thanh Bằng/Trắc theo quy tắc bề mặt đã khai báo.","Kiểm thử từng thanh và từ nhiều âm tiết."],practice:["Dùng fixture gán nhãn thủ công.","Đo agreement trên holdout."],assessment:["Kết quả lặp lại được.","Không suy ra luật thơ hoàn chỉnh từ số đếm."]},
      {id:"linguistic_claim_boundaries",objectives:["Phân biệt phân tích hình thức với diễn giải ngữ nghĩa.","Nêu giới hạn với vần, nhịp, luật thơ và dụng ý nghệ thuật."],practice:["Soạn test case mơ hồ.","Kiểm tra output có tuyên bố quá mức."],assessment:["Không tự nhận hiểu ngữ nghĩa hoặc đánh giá toàn diện bài thơ.","Giải thích đúng phạm vi thuật toán."]}
    ]
  }
});

const NATIVE_AGENT_PROFILE = Object.freeze({
  id:"agent:native-bot-capabilities", key:"native-bot-capabilities", targetType:"registered-agent",
  name:"OpenMind Native Bot Capability Agent",
  specialty:"Deterministic and bounded task capabilities",
  requiredCompetencyIds:["domain_expertise","synthesis","collaboration","information_management","question_answering","reading_comprehension","presentation","evidence_calibration","bounded_input_validation","structured_output","capability_contracts"],
  competencyApplicability:{
    psychological_communication:"NOT_APPLICABLE: this deterministic helper does not converse or infer user psychology.",
    language:"LIMITED: text normalization and transcript cleanup only; no free-form language generation."
  },
  modules:[
    {id:"bounded_input_validation",objectives:["Validate type, size, ranges and supported syntax before processing.","Reject malformed input and unsafe expressions."],practice:["Test maximum-size arrays and text.","Test division by zero, cycles and invalid task dependencies."],assessment:["Invalid inputs fail closed.","No unbounded execution or arbitrary code evaluation."]},
    {id:"structured_output",objectives:["Return stable typed results with explicit status and limitations.","Keep caller-provided sources distinct from independently verified content."],practice:["Test arithmetic, text analysis and source-structuring outputs.","Validate error envelopes."],assessment:["Outputs match declared contracts.","No synthetic success or invented external verification."]},
    {id:"capability_contracts",objectives:["Expose only explicitly registered bounded capabilities.","Keep network, filesystem, shell and actuator access unavailable unless separately authorized."],practice:["Test every declared capability and denied operation.","Check integration through AgentRegistry and task-bot composition."],assessment:["No undeclared capability executes.","No external side effects occur."]}
  ],
  workflow:["validate_identity_and_input","check_contract_and_bounds","execute_deterministic_capability","validate_output","record_evidence_and_limitations"],
  trainingMode:"deterministic_contract_and_regression_validation",
  modelWeightTraining:"NOT_APPLICABLE"
});

const EXPERT_NETWORK_PROFILE = Object.freeze({
  id:"expert:vietnamese-literature-specialist-network",
  targetType:"domain-expert-network",
  name:"Vietnamese Literature Specialist Network",
  specialty:"Literature, poetics, knowledge, history, character and comparison",
  requiredCompetencyIds:["domain_expertise","synthesis","collaboration","information_management","psychological_communication","question_answering","reading_comprehension","presentation","language","evidence_calibration","literary_analysis","source_grounding","interpretive_boundaries"],
  modules:[
    {id:"literary_analysis",objectives:["Analyze literary devices and structure using the supplied text.","Separate textual evidence from interpretation and historical context."],practice:["Build claim-evidence-analysis tables.","Compare characters, motifs and narrative structure."],assessment:["Interpretations cite textual evidence.","No invented quotations or unsupported author intent."]},
    {id:"source_grounding",objectives:["Use supplied knowledge records and provenance.","Distinguish canonical text, commentary and uncertain references."],practice:["Cross-check two records.","Flag missing edition, author or source metadata."],assessment:["Claims are traceable.","Unverified sources remain labeled."]},
    {id:"interpretive_boundaries",objectives:["State the analytical scope and uncertainty.","Keep translation dependent on its separately configured adapter."],practice:["Analyze ambiguous lines with alternatives.","Identify tasks that require a human or unavailable adapter."],assessment:["No fabricated source text.","No claim that a missing translation adapter ran."]}
  ],
  workflow:["identify_text_and_task","retrieve_grounded_context","analyze_domain_evidence","compare_interpretations","present_caveats_and_sources"],
  trainingMode:"domain_expert_case_review",
  availability:"CONDITIONALLY_AVAILABLE",
  boundaries:["Only registered specialists are callable.","Translation requires a separately configured conversation adapter.","No invented quotations or source citations."]
});

const BUILT_INS = Object.freeze([
  { id:"naive-bayes-text-classifier", type:TYPES.SUPERVISED_LEARNING, generative:false, path:"library/machine_learning/naive_bayes_text_classifier", status:"implemented_module" },
  { id:"knn-classifier", type:TYPES.SUPERVISED_LEARNING, generative:false, path:"library/machine_learning/knn_classifier", status:"implemented_module" },
  { id:"decision-tree-classifier", type:TYPES.SUPERVISED_LEARNING, generative:false, path:"library/machine_learning/decision_tree_classifier", status:"implemented_module" },
  { id:"kmeans-clustering", type:TYPES.UNSUPERVISED_LEARNING, generative:false, path:"library/machine_learning/kmeans_clustering", status:"implemented_module" },
  { id:"collaborative-filtering-recommender", type:TYPES.RECOMMENDATION, generative:false, path:"library/machine_learning/collaborative_filtering_recommender", status:"implemented_module" },
  { id:"q-learning-agent", type:TYPES.REINFORCEMENT_LEARNING, generative:false, path:"library/machine_learning/q_learning_agent", status:"implemented_module" },
  { id:"probability-averaging-ensemble", type:TYPES.SUPERVISED_LEARNING, generative:false, path:"library/machine_learning/probability_averaging_ensemble", status:"implemented_module" },
  { id:"game-content-validator", type:TYPES.RULE_BASED, generative:false, path:"library/specialized_ai/game_content_validator", status:"implemented_module" },
  { id:"vietnamese-poetry-surface-analyzer", type:TYPES.RULE_BASED, generative:false, path:"library/specialized_ai/vietnamese_poetry_surface_analyzer", status:"implemented_module" }
]);

export { TYPES as NON_GENERATIVE_AI_TYPES };

export class NonGenerativeAIRegistry {
  constructor({ includeBuiltIns = true } = {}) {
    this.entries = new Map();
    if (includeBuiltIns) for (const entry of BUILT_INS) this.register(entry);
  }

  register(entry) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) throw new TypeError("AI entry must be an object");
    const { id, type, generative = false, handler = null, path = null, status = null } = entry;
    if (typeof id !== "string" || !/^[a-z0-9][a-z0-9._-]*$/.test(id)) throw new TypeError("AI id is invalid");
    if (!Object.values(TYPES).includes(type)) throw new TypeError("AI type is not a supported non-generative category");
    if (generative !== false) throw new Error("Generative AI must be registered in the generative model/provider layer, not NonGenerativeAIRegistry");
    if (handler !== null && typeof handler !== "function" && typeof handler !== "object") throw new TypeError("AI handler must be callable or an adapter object");
    if (handler && typeof handler !== "function" && typeof handler.run !== "function") throw new TypeError("AI adapter object must implement run()");
    if (this.entries.has(id)) throw new Error("Duplicate AI system: " + id);
    const record = Object.freeze({ id, entityId:"ai_system:" + id, entityType:"ai_system", type, generative:false, path, status:status || (handler ? "runtime_registered" : "implementation_reference"), handler });
    this.entries.set(id, record);
    return record;
  }

  get(id) { return this.entries.get(id) || null; }
  list({ type = null } = {}) {
    return [...this.entries.values()].filter(item => !type || item.type === type)
      .map(({handler, ...item}) => item).sort((a,b) => a.id.localeCompare(b.id));
  }

  getTrainingPlan(id) {
    const entry = this.entries.get(id);
    if (!entry) return null;
    const profile = MODEL_PROFILES[id];
    if (!profile) return null;
    return {
      targetId:"ai_system:" + id,
      entityId:entry.entityId,
      name:id,
      type:entry.type,
      status:entry.status,
      path:entry.path,
      trainingMode:profile.trainingMode,
      specialty:profile.specialty,
      userCompetencies:clone(NON_GENERATIVE_USER_COMPETENCIES),
      competencyApplicability:clone(MODEL_COMPETENCY_APPLICABILITY),
      technicalCompetencies:clone(TECHNICAL_COMPETENCIES),
      specialtyModules:clone(profile.modules),
      trainingApi:[...profile.trainingApi],
      evaluation:{
        primaryMetric:profile.primaryMetric,
        minimumScore:profile.minimumScore,
        direction:profile.direction,
        minimumHeldOutCases:profile.minimumHeldOutCases,
        requireBaselineComparison:true,
        requireDatasetFingerprint:true,
        requireArtifactFingerprint:profile.requiresArtifactFingerprint ?? profile.trainingMode==="fit_and_held_out_evaluation",
        artifactKind:profile.artifactKind || (profile.trainingMode==="fit_and_held_out_evaluation"?"model_parameters":null),
        humanReviewRequired:true,
        automaticPromotion:false
      },
      trainingWorkflow:["baseline_evaluation","review_and_fingerprint_dataset","fit_or_run_deterministic_algorithm","tune_on_validation_only","evaluate_on_held_out_cases","analyze_errors_and_bias","record_artifact_and_provenance","human_review"],
      modelWeightTraining:"NOT_PERFORMED_BY_CURRICULUM_OR_EVALUATOR"
    };
  }

  evaluateTrainingCheckpoint(id, report) {
    const plan=this.getTrainingPlan(id);
    if(!plan)return {ok:false,status:"AI_TRAINING_PROFILE_NOT_FOUND",targetId:id};
    if(!isRecord(report)||!Array.isArray(report.assessments))throw new TypeError("report.assessments must be an array");
    const required=[...plan.technicalCompetencies.map(item=>item.id),...plan.specialtyModules.map(item=>item.id)];
    const seen=new Map();
    for(const item of report.assessments){
      if(!isRecord(item)||typeof item.competencyId!=="string")throw new TypeError("Each assessment requires competencyId");
      if(seen.has(item.competencyId))throw new TypeError("Duplicate assessment: "+item.competencyId);
      if(!required.includes(item.competencyId))throw new TypeError("Unknown competency: "+item.competencyId);
      const valid=typeof item.passed==="boolean"&&typeof item.evidence==="string"&&item.evidence.trim().length>=12&&
        Number.isSafeInteger(item.heldOutCases)&&item.heldOutCases>=1;
      seen.set(item.competencyId,{passed:valid&&item.passed,evidenceProvided:valid,heldOutCases:valid?item.heldOutCases:0});
    }
    const missing=required.filter(key=>!seen.has(key));
    const results=required.map(competencyId=>{
      const item=seen.get(competencyId);
      return {competencyId,passed:item?.passed===true,evidenceProvided:item?.evidenceProvided===true,heldOutCases:item?.heldOutCases||0};
    });
    const evaluator=typeof report.evaluator==="string"&&report.evaluator.trim()?report.evaluator.trim():null;
    const checkpointId=typeof report.checkpointId==="string"&&report.checkpointId.trim()?report.checkpointId.trim():null;
    const datasetFingerprint=typeof report.datasetFingerprint==="string"&&/^[a-f0-9]{64}$/.test(report.datasetFingerprint);
    const metric=report.candidateMetrics?.[plan.evaluation.primaryMetric];
    const baseline=report.baselineMetrics?.[plan.evaluation.primaryMetric];
    const metricValid=Number.isFinite(metric)&&Number.isFinite(baseline);
    const heldOutCases=Number.isSafeInteger(report.heldOutCases)?report.heldOutCases:0;
    const artifactFingerprint=typeof report.artifactFingerprint==="string"&&/^[a-f0-9]{64}$/.test(report.artifactFingerprint);
    const artifactRequired=plan.evaluation.requireArtifactFingerprint;
    const improved=metricValid&&(plan.evaluation.direction==="lower"?metric<=baseline:metric>=baseline)&&
      (plan.evaluation.minimumScore===null||metric>=plan.evaluation.minimumScore);
    const complete=missing.length===0&&evaluator!==null&&checkpointId!==null&&datasetFingerprint&&
      heldOutCases>=plan.evaluation.minimumHeldOutCases&&metricValid&&(!artifactRequired||artifactFingerprint);
    const passed=complete&&improved&&results.every(item=>item.passed)&&results.every(item=>item.evidenceProvided);
    return {
      ok:complete,
      targetId:"ai_system:"+id,
      checkpointId,
      evaluator,
      requiredCompetencyCount:required.length,
      passedCompetencyCount:results.filter(item=>item.passed).length,
      score:required.length?Math.round(results.filter(item=>item.passed).length/required.length*100):0,
      missing,
      results,
      metric:{name:plan.evaluation.primaryMetric,baseline:Number.isFinite(baseline)?baseline:null,candidate:Number.isFinite(metric)?metric:null,improved},
      heldOutCases,
      datasetFingerprint:datasetFingerprint?report.datasetFingerprint:null,
      artifactFingerprint:artifactFingerprint?report.artifactFingerprint:null,
      status:passed?"CHECKPOINT_PASSED_PENDING_HUMAN_REVIEW":complete?"CHECKPOINT_NOT_PASSED":"ASSESSMENT_INCOMPLETE",
      trainingArtifactStatus:artifactRequired?(artifactFingerprint?"ARTIFACT_REPORTED_NOT_INDEPENDENTLY_VERIFIED":"NOT_VERIFIED"):"NOT_APPLICABLE_DETERMINISTIC_MODULE",
      trainingArtifactKind:plan.evaluation.artifactKind||null,
      modelWeightTraining:plan.evaluation.artifactKind==="q_table_state"
        ?"NOT_APPLICABLE_TABULAR_Q_TABLE"
        :artifactRequired?(artifactFingerprint?"FITTED_MODEL_ARTIFACT_REPORTED_NOT_INDEPENDENTLY_VERIFIED":"NOT_VERIFIED")
        :"NOT_APPLICABLE_DETERMINISTIC_MODULE",
      humanReviewRequired:true,
      automaticPromotion:false,
      note:"This evaluator validates submitted evidence; it does not fit models, verify artifact contents or promote a model."
    };
  }

  async run(id, input, context = {}) {
    const entry = this.entries.get(id);
    if (!entry) return { ok:false, status:"not_found", code:"AI_SYSTEM_NOT_REGISTERED", id };
    if (!entry.handler) return { ok:false, status:"unavailable", code:"AI_HANDLER_NOT_BOUND", id, implementation:entry.path };
    const run = typeof entry.handler === "function" ? entry.handler : entry.handler.run.bind(entry.handler);
    return run(input, context);
  }
}

export const nonGenerativeAIRegistry = new NonGenerativeAIRegistry();

function evaluateGenericCheckpoint(targetId, requiredCompetencyIds, report, {
  passingScore=85, minimumHeldOutCases=5, trainingMode="contract_and_regression", requireFingerprint=true
}={}) {
  if(!isRecord(report)||!Array.isArray(report.assessments))throw new TypeError("report.assessments must be an array");
  const required=[...new Set(requiredCompetencyIds)];
  const seen=new Map();
  for(const item of report.assessments){
    if(!isRecord(item)||typeof item.competencyId!=="string")throw new TypeError("Each assessment requires competencyId");
    if(seen.has(item.competencyId))throw new TypeError("Duplicate assessment: "+item.competencyId);
    if(!required.includes(item.competencyId))throw new TypeError("Unknown competency: "+item.competencyId);
    const valid=typeof item.passed==="boolean"&&typeof item.evidence==="string"&&item.evidence.trim().length>=12&&
      Number.isSafeInteger(item.heldOutCases)&&item.heldOutCases>=1;
    seen.set(item.competencyId,{passed:valid&&item.passed,evidenceProvided:valid,heldOutCases:valid?item.heldOutCases:0});
  }
  const missing=required.filter(id=>!seen.has(id));
  const results=required.map(competencyId=>{
    const item=seen.get(competencyId);
    return {competencyId,passed:item?.passed===true,evidenceProvided:item?.evidenceProvided===true,heldOutCases:item?.heldOutCases||0};
  });
  const evaluator=typeof report.evaluator==="string"&&report.evaluator.trim()?report.evaluator.trim():null;
  const checkpointId=typeof report.checkpointId==="string"&&report.checkpointId.trim()?report.checkpointId.trim():null;
  const heldOutCases=Number.isSafeInteger(report.heldOutCases)?report.heldOutCases:0;
  const fingerprint=typeof report.evaluationFingerprint==="string"&&/^[a-f0-9]{64}$/.test(report.evaluationFingerprint);
  const baseline=Number.isFinite(report.baselineScore)?report.baselineScore:null;
  const candidate=Number.isFinite(report.candidateScore)?report.candidateScore:null;
  const metricValid=baseline!==null&&candidate!==null&&candidate>=baseline;
  const complete=missing.length===0&&evaluator!==null&&checkpointId!==null&&heldOutCases>=minimumHeldOutCases&&
    (!requireFingerprint||fingerprint)&&baseline!==null&&candidate!==null;
  const score=required.length?Math.round(results.filter(item=>item.passed).length/required.length*100):0;
  const passed=complete&&score>=passingScore&&results.every(item=>item.passed)&&metricValid;
  return {
    ok:complete,targetId,checkpointId,evaluator,score,passingScore,
    requiredCompetencyCount:required.length,passedCompetencyCount:results.filter(item=>item.passed).length,
    missing,results,heldOutCases,baselineScore:baseline,candidateScore:candidate,
    evaluationFingerprint:fingerprint?report.evaluationFingerprint:null,
    status:passed?"CHECKPOINT_PASSED_PENDING_HUMAN_REVIEW":complete?"CHECKPOINT_NOT_PASSED":"ASSESSMENT_INCOMPLETE",
    trainingMode,modelWeightTraining:"NOT_PERFORMED_OR_VERIFIED",
    humanReviewRequired:true,automaticPromotion:false,
    note:"A passing contract checkpoint is not evidence of updated model weights or production readiness."
  };
}

export class NonGenerativeAICompetencyTrainingSystem {
  constructor({
    agentTraining=defaultAgentCompetencyTraining,
    botTraining=defaultAgentCompetencyFramework,
    aiRegistry=nonGenerativeAIRegistry,
    agentCatalog=AGENT_CATALOG,
    botCatalog=BOT_CATALOG,
    expertCatalog=EXPERT_CATALOG,
    passingScore=90
  }={}) {
    if(!agentTraining||typeof agentTraining.listAgentKeys!=="function"||typeof agentTraining.getTrainingPlan!=="function")throw new TypeError("agentTraining must provide registered-Agent curriculum APIs");
    if(!botTraining||typeof botTraining.listAgentIds!=="function"||typeof botTraining.getTrainingPlan!=="function")throw new TypeError("botTraining must provide task-Bot curriculum APIs");
    if(!aiRegistry||typeof aiRegistry.list!=="function"||typeof aiRegistry.getTrainingPlan!=="function")throw new TypeError("aiRegistry must provide non-generative AI training APIs");
    if(!isRecord(agentCatalog)||!Array.isArray(agentCatalog.agents))throw new TypeError("agentCatalog must contain agents");
    if(!isRecord(botCatalog)||!Array.isArray(botCatalog.bots))throw new TypeError("botCatalog must contain bots");
    if(!isRecord(expertCatalog)||!Array.isArray(expertCatalog.entries))throw new TypeError("expertCatalog must contain entries");
    if(!Number.isFinite(passingScore)||passingScore<1||passingScore>100)throw new RangeError("passingScore must be 1..100");
    this.agentTraining=agentTraining;
    this.botTraining=botTraining;
    this.aiRegistry=aiRegistry;
    this.agentCatalog=agentCatalog;
    this.botCatalog=botCatalog;
    this.expertCatalog=expertCatalog;
    this.passingScore=passingScore;
  }

  listTargets() {
    const targets=[];
    const registeredAgentKeys=new Set(this.agentTraining.listAgentKeys());
    for(const agent of this.agentCatalog.agents){
      if(!agent||typeof agent.key!=="string")continue;
      const custom=agent.key==="native-bot-capabilities";
      targets.push({
        id:"agent:"+agent.key,targetType:"registered-agent",key:agent.key,name:agent.name||agent.key,
        path:agent.module||null,status:agent.status||"unknown",generative:false,
        curriculumAvailable:registeredAgentKeys.has(agent.key)||custom,
        curriculumSource:registeredAgentKeys.has(agent.key)?"registered_agent_competency_training":custom?"native_capability_agent_profile":null
      });
    }
    for(const bot of this.botCatalog.bots){
      if(!bot||typeof bot.id!=="string")continue;
      const curriculumAvailable=Boolean(this.botTraining.getProfile(bot.id));
      targets.push({
        id:"bot:"+bot.id,targetType:"task-bot",key:bot.id,name:bot.name||bot.id,
        path:"agents/bots/registry.json",status:"REGISTERED_ROLE_PROFILE",generative:false,
        curriculumAvailable,
        generativeDependency:"May use a host-configured generative conversation adapter; this program trains the bot role and does not modify the base model."
      });
    }
    for(const entry of this.aiRegistry.list()){
      if(entry.generative!==false)continue;
      targets.push({
        id:"ai_system:"+entry.id,targetType:"non-generative-ai",key:entry.id,name:entry.id,
        path:entry.path,status:entry.status,generative:false,curriculumAvailable:Boolean(this.aiRegistry.getTrainingPlan(entry.id))
      });
    }
    for(const entry of this.expertCatalog.entries){
      if(!entry||typeof entry.id!=="string")continue;
      targets.push({
        id:"expert:"+entry.id,targetType:"domain-expert-network",key:entry.id,name:entry.id,
        path:entry.implementation||entry.adapter||null,status:entry.status||"catalogued",generative:false,
        curriculumAvailable:entry.id==="vietnamese-literature-specialist-network"
      });
    }
    const ids=new Set();
    for(const target of targets){
      if(ids.has(target.id))throw new Error("Duplicate non-generative AI training target: "+target.id);
      ids.add(target.id);
    }
    return targets.sort((a,b)=>a.targetType.localeCompare(b.targetType)||a.id.localeCompare(b.id));
  }

  getCoverageReport() {
    const targets=this.listTargets();
    const gaps=targets.filter(target=>target.curriculumAvailable!==true).map(target=>target.id);
    const excludedGenerative=[
      "openmind-primary","generative-runtime","foundation-models","model-provider-router",
      "provider-adapters","generative-teacher-pipeline","generative-model-weights"
    ];
    const counts={};
    for(const target of targets)counts[target.targetType]=(counts[target.targetType]||0)+1;
    const registeredAgentKeys=this.agentTraining.listAgentKeys();
    const expectedAgentKeys=this.agentCatalog.agents.map(item=>item.key).filter(Boolean);
    const botIds=this.botCatalog.bots.map(item=>item.id).filter(Boolean);
    const missingAgentProfiles=expectedAgentKeys.filter(key=>!registeredAgentKeys.includes(key)&&key!=="native-bot-capabilities");
    const missingBotProfiles=botIds.filter(key=>!this.botTraining.getProfile(key));
    return {
      status:gaps.length||missingAgentProfiles.length||missingBotProfiles.length?"COVERAGE_GAPS":"COVERAGE_COMPLETE",
      targetCount:targets.length,coveredCount:targets.length-gaps.length,coverageGaps:gaps,
      counts,missingAgentProfiles,missingBotProfiles,
      generativeAIExcluded:true,excludedGenerativeTargets:excludedGenerative,
      competencies:NON_GENERATIVE_USER_COMPETENCIES.map(item=>item.id),
      policy:{
        generativeModelWeightsModified:false,
        humanReviewRequired:true,
        automaticPromotion:false,
        generatedTrainingSamplesRequireReview:true,
        psychologicalScope:"Non-clinical respectful communication only; no diagnosis, treatment, manipulation or therapist impersonation."
      }
    };
  }

  getTrainingPlan(targetId) {
    if(typeof targetId!=="string"||!targetId.trim())throw new TypeError("targetId is required");
    const target=this.listTargets().find(item=>item.id===targetId.trim());
    if(!target)return null;
    if(!target.curriculumAvailable)return {targetId:target.id,targetType:target.targetType,status:"CURRICULUM_GAP",name:target.name};
    if(target.targetType==="registered-agent"){
      if(target.key==="native-bot-capabilities")return {...clone(NATIVE_AGENT_PROFILE),targetId:target.id,name:target.name,status:"CURRICULUM_READY_EVIDENCE_PENDING"};
      const plan=this.agentTraining.getTrainingPlan(target.key);
      return {
        ...plan,targetId:target.id,targetType:target.targetType,name:target.name,
        requiredCompetencyIds:[
          ...plan.sharedCompetencies.map(item=>item.id),
          ...plan.specialtyModules.map(item=>item.id),
          plan.qualityGate?.id||"evidence_calibration"
        ],
        status:"CURRICULUM_READY_EVIDENCE_PENDING"
      };
    }
    if(target.targetType==="task-bot"){
      const plan=this.botTraining.getTrainingPlan(target.key);
      return {
        ...plan,targetId:target.id,targetType:target.targetType,name:target.name,
        requiredCompetencyIds:[
          ...plan.sharedCompetencies.map(item=>item.id),
          ...plan.modules.map(item=>item.id)
        ],
        status:"CURRICULUM_READY_EVIDENCE_PENDING",
        modelWeightTraining:"NOT_PERFORMED_OR_VERIFIED"
      };
    }
    if(target.targetType==="non-generative-ai"){
      return {...this.aiRegistry.getTrainingPlan(target.key),targetId:target.id,targetType:target.targetType};
    }
    if(target.targetType==="domain-expert-network"){
      return {
        ...clone(EXPERT_NETWORK_PROFILE),targetId:target.id,
        status:"CURRICULUM_READY_CONDITIONALLY_AVAILABLE",
        domainKeys:[...(this.expertCatalog.entries.find(item=>item.id===target.key)?.domain_keys||[])]
      };
    }
    return null;
  }

  getStatus(targetId) {
    const plan=this.getTrainingPlan(targetId);
    if(!plan)return {targetId,status:"AI_TRAINING_TARGET_NOT_FOUND",curriculumAvailable:false};
    return {
      targetId:plan.targetId,targetType:plan.targetType||null,
      curriculumAvailable:!["CURRICULUM_GAP"].includes(plan.status),
      status:plan.status||"CURRICULUM_READY_EVIDENCE_PENDING",
      requiredCompetencyCount:plan.requiredCompetencyIds?.length||plan.technicalCompetencies?.length||0,
      modelWeightTraining:plan.modelWeightTraining||"NOT_PERFORMED_OR_VERIFIED"
    };
  }

  buildTrainingGuide(targetId) {
    const plan=this.getTrainingPlan(targetId);
    if(!plan)return "";
    const lines=[
      "OPENMIND NON-GENERATIVE AI COMPETENCY TRAINING PLAN",
      "Target: "+plan.targetId,
      "Specialty: "+(plan.specialty||plan.name||""),
      "Training mode: "+(plan.trainingMode||"curriculum_and_held_out_assessment"),
      "This guide is curriculum/evaluation material, not evidence of completed training."
    ];
    if(plan.sharedCompetencies)for(const item of plan.sharedCompetencies)lines.push(item.name+": "+(item.objectives||[]).join(" "));
    if(plan.technicalCompetencies)for(const item of plan.technicalCompetencies)lines.push(item.name+": "+item.objectives.join(" "));
    for(const module of plan.specialtyModules||plan.modules||[])lines.push(module.id+": "+(module.objectives||[]).join(" "));
    for(const [key,value] of Object.entries(plan.competencyApplicability||{}))lines.push(key+": "+value);
    lines.push("Workflow: "+(plan.workflow||plan.trainingWorkflow||[]).join(" -> "));
    lines.push("Boundaries: "+(plan.boundaries||[]).join(" "));
    return lines.join("\n").slice(0,20000);
  }

  evaluateCheckpoint(targetId, report) {
    const plan=this.getTrainingPlan(targetId);
    if(!plan||plan.status==="CURRICULUM_GAP")return {ok:false,status:"AI_TRAINING_TARGET_NOT_AVAILABLE",targetId};
    if(plan.targetType==="registered-agent"&&plan.key!=="native-bot-capabilities"&&plan.requiredCompetencyIds){
      const result=this.agentTraining.evaluateCheckpoint(plan.agentKey||targetId.slice("agent:".length),report);
      return {...result,targetId,requiredCompetencyIds:[...plan.requiredCompetencyIds]};
    }
    if(plan.targetType==="non-generative-ai"){
      return this.aiRegistry.evaluateTrainingCheckpoint(plan.key||targetId.slice("ai_system:".length),report);
    }
    const required=plan.requiredCompetencyIds||plan.competencies||[];
    const reportResult=evaluateGenericCheckpoint(targetId,required,report,{
      passingScore:this.passingScore,
      minimumHeldOutCases:5,
      trainingMode:plan.trainingMode||"competency_and_held_out_regression",
      requireFingerprint:true
    });
    return {
      ...reportResult,
      modelWeightTraining:plan.targetType==="task-bot"?"NOT_PERFORMED_OR_VERIFIED":"NOT_APPLICABLE_OR_NOT_VERIFIED",
      note:"A passing checkpoint is pending human review and does not imply model-weight training or production readiness."
    };
  }
}

export const defaultNonGenerativeAICompetencyTraining = new NonGenerativeAICompetencyTrainingSystem();

export { NonGenerativeTrainingExecutionSystem, defaultNonGenerativeTrainingExecution } from "./training-execution.js";
