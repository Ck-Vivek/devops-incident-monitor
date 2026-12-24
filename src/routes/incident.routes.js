const express=require("express");
const{
    listIncidents,
    getIncident,
    patchIncident
}=require("../controllers/incident.controller");

const authenticateToken=require("../middleware/auth.middleware");

const router=express.Router();

router.get("/",authenticateToken,listIncidents);
router.get("/:id",authenticateToken,getIncident);
router.patch("/:id",authenticateToken,patchIncident);

module.exports=router;