export const demoTrip = {
  id:"demo-rajasthan", name:"Rajasthan escape", origin:"Delhi", destination:"Udaipur",
  start_date:"2026-12-12", end_date:"2026-12-17", currency:"INR", join_code:"RAJ26",
  members:[
    {id:"aman",name:"Aman",role:"admin",status:"active"},
    {id:"riya",name:"Riya",role:"member",status:"active"},
    {id:"karan",name:"Karan",role:"member",status:"active"},
    {id:"neha",name:"Neha",role:"member",status:"active",joined_at:"2026-12-15"}
  ],
  stops:[
    {id:"s1",name:"Delhi",kind:"origin",arrival:"2026-12-12T08:00",stay:"0 nights",notes:"Meet at New Delhi station"},
    {id:"s2",name:"Jaipur",kind:"stop",arrival:"2026-12-12T14:00",stay:"2 nights",notes:"Amber Fort, old city"},
    {id:"s3",name:"Ajmer",kind:"stop",arrival:"2026-12-14T11:00",stay:"1 night",notes:"Add this stop to the route"},
    {id:"s4",name:"Pushkar",kind:"stop",arrival:"2026-12-15T10:00",stay:"1 night",notes:"Lake and sunset"},
    {id:"s5",name:"Udaipur",kind:"destination",arrival:"2026-12-16T16:00",stay:"1 night",notes:"City Palace and lakes"}
  ],
  legs:["Train","Cab","Bus","Car"],
  expenses:[
    {id:"e1",title:"Jaipur hotel",category:"Stay",amount:9000,paidBy:"Aman",date:"2026-12-12",split:["Aman","Riya","Karan"],fixed:true},
    {id:"e2",title:"Dinner in Jaipur",category:"Food",amount:2400,paidBy:"Riya",date:"2026-12-13",split:["Aman","Riya","Karan"],fixed:false},
    {id:"e3",title:"Scooter rental",category:"Transport",amount:1200,paidBy:"Karan",date:"2026-12-15",split:["Aman","Riya","Karan","Neha"],fixed:false},
    {id:"e4",title:"Lake boat ride",category:"Activities",amount:1600,paidBy:"Neha",date:"2026-12-16",split:["Aman","Riya","Neha"],fixed:false}
  ]
};
