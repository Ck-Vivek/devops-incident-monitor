const {
    getUserIncidents,
    getIncidentById,
    updateIncident,
}=require("../services/incident.service");

const VALID_STATUSES=["OPEN","INVESTIGATING","RESOLVED"];
const listIncidents=async(req,res)=>{
    try{
        const {status,severity}=req.query;
        const incidents=await getUserIncidents(req.user.id,{status,severity});

        return res.status(200).json({
            count:incidents.length,
            incidents
        });
    }catch(error){
        console.error("Failed to fetch incidents: ",error);
        return res.status(500).json({
            message: "Failed to retrieve incidents"
        });
    }
};
const getIncident=async(req,res)=>{
    try{
        const incident =await getIncidentById(req.params.id,req.user.id);
        if(!incident){
            return res.status(404).json({
                message:"Incdent not found"
            });
                }
                return res.status(200).json({
                    incident
                });
    }catch(error){
        console.error("Failed to fetch incident: ",error);
        return res.status(500).json({
            message:"Failed to retrieve incident"
        });

    }
};

const patchIncident=async(req,res)=>{
    try{
        const{status,assigned_to,resolution_note}=req.body;
        if(status && !VALID_STATUSES.includes(status.toUpperCase())){
            return res.status(400).json({
                message:`Invalid status values: ${VALID_STATUSES.join(", ")}`
            });
        }

        const updated =await updateIncident(req.params.id, req.user.id,{
            status,
            assigned_to,
            resolution_note
        });
        if (!updated){
            return res.status(404).json({
                message:"Incident not found"
            });

        }
        return res.status(200).json({
            message:"Incident updated successfully",
            incident: updated
        });
    }catch(error){
        console.error("Failed to update incident:",error);
        return res.status(500).json({
            message:"Failed to update incident"
        });

    }
};

module.exports={
    listIncidents,
    getIncident,
    patchIncident
};
