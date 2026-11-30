import test from "node:test";
import assert from "node:assert/strict";
import {LocalTextSearch,normalizeSearchText} from "../index.js";
const records=[
 {id:"truyen-kieu",title:"Truyện Kiều",author:"Nguyễn Du",desc:"Đoạn trường tân thanh",tags:["truyện thơ"],cam_xuc:["bi thương"]},
 {id:"chi-pheo",title:"Chí Phèo",author:"Nam Cao",desc:"Người nông dân trước cách mạng",tags:["truyện ngắn"],cam_xuc:["bi kịch"]},
 {id:"tay-tien",title:"Tây Tiến",author:"Quang Dũng",desc:"Người lính và núi rừng",tags:["thơ"],cam_xuc:["hào hùng"]}
];
test("normalizes Vietnamese input",()=>assert.equal(normalizeSearchText("TRUYỆN Kiều!"),"truyen kieu"));
test("ranks exact title above broad matches",()=>{
 const result=new LocalTextSearch(records).search("Truyện Kiều");
 assert.equal(result[0].id,"truyen-kieu"); assert.ok(result[0].score>1000);
});
test("supports author, tags and mood fields",()=>{
 const search=new LocalTextSearch(records);
 assert.equal(search.search("Nguyễn Du")[0].id,"truyen-kieu");
 assert.equal(search.search("bi thương")[0].id,"truyen-kieu");
});
test("builds a local inverted index and reports TF-IDF",()=>{
 const search=new LocalTextSearch(records); const result=search.search("người nông dân");
 assert.ok(result.length); assert.ok(result[0].reasons.includes("tf-idf"));
 assert.equal(search.stats().documents,3);
});
test("returns empty for empty query and can replace records",()=>{
 const search=new LocalTextSearch(records); assert.deepEqual(search.search(""),[]);
 search.setRecords([{id:"new",title:"Một tác phẩm mới"}]); assert.equal(search.search("tác phẩm mới")[0].id,"new");
});
test("does not mutate source records or retain duplicate identifiers",()=>{
 const copy=records[0]; const search=new LocalTextSearch([copy,{...copy,title:"Duplicate"}]);
 assert.equal(search.stats().documents,1); assert.equal(copy.title,"Truyện Kiều");
});