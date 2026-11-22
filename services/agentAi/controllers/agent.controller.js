// import Agent from "../models/agent.model.js";
// import KnowledgeChunk from "../models/knowledgeChunk.model.js";

// export const createAgent = async (req, res) => {
//   try {
//     console.log("hell0")
//     const { name, knowledgeBase, instructions, tools } = req.body;
//     if (!name || !knowledgeBase || !instructions || !tools) {
//       return res.status(400).json({ message: "send all details" });
//     }

//     const userId = req.user?._id;
//     const existingAgentName = await Agent.findOne({ name, userId });
//     if (existingAgentName) {
//       return res.status(400).json({ message: "agent's name should be unique !" });
//     }

//     const agent = await Agent.create({
//       name,
//       knowledgeBase,
//       instructions,
//       tools,
//       userId,
//     });

//     if (Array.isArray(req.body.knowledgeDocIds) && req.body.knowledgeDocIds.length > 0) {
//   await KnowledgeChunk.updateMany(
//     { userId, docId: { $in: req.body.knowledgeDocIds } },
//     { $set: { agentId: String(agent._id) } }
//   );
// }
//     console.log("Agent Create Successfully !!!!");
//     return res.status(201).json(agent);
//   } catch (error) {
//     console.log(error);
//     return res.status(500).json({ message: `create agent error ${error}` });
//   }
// };

// export const getAllAgents = async (req, res) => {
//   try {
//     const userId = req.user?._id;
//     const agents = await Agent.find({ userId });

//     return res.status(200).json(agents);
//   } catch (error) {
//     return res.status(500).json({ message: `get all agents error ${error}` });
//   }
// };

// export const getAgentById = async (req, res) => {
//   try {
//     const userId = req.user?._id;
//     const agent = await Agent.findOne({ _id: req.params.id, userId });
//     if (!agent) {
//       return res.status(404).json({ message: "Agent not found" });
//     }
//     return res.status(200).json(agent);
//   } catch (error) {
//     return res.status(500).json({ message: `get agent by id error ${error}` });
//   }
// };

// export const deleteAgent = async (req, res) => {
//   try {
//     const userId = req.user?._id;
//     const agent = await Agent.findOneAndDelete({ _id: req.params.id, userId });
//     if (!agent) {
//       return res.status(404).json({ message: "Agent not found" });
//     }
//     await KnowledgeChunk.deleteMany({ userId, agentId: String(agent._id) });
//     return res.status(200).json(agent);
//   } catch (error) {
//     return res.status(500).json({ message: `delete agent error ${error}` });
//   }
// };


import Agent from "../models/agent.model.js";
import KnowledgeChunk from "../models/knowledgeChunk.model.js";

export const createAgent = async (req, res) => {
  try {
    const { name, knowledgeBase, instructions, tools, knowledgeDocIds } = req.body;
    if (!name || !knowledgeBase || !instructions || !tools) {
      return res.status(400).json({ message: "send all details" });
    }

    const userId = req.user?._id;
    const existingAgentName = await Agent.findOne({ name, userId });
    if (existingAgentName) {
      return res.status(400).json({ message: "agent's name should be unique !" });
    }

    const agent = await Agent.create({
      name,
      knowledgeBase,
      instructions,
      tools,
      userId,
    });

    if (Array.isArray(knowledgeDocIds) && knowledgeDocIds.length > 0) {
      await KnowledgeChunk.updateMany(
        {
          userId,
          docId: { $in: knowledgeDocIds },
        },
        { $set: { agentId: String(agent._id) } }
      );
    }

    console.log("Agent Create Successfully !!!!");
    return res.status(201).json(agent);
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: `create agent error ${error}` });
  }
};

export const getAllAgents = async (req, res) => {
  try {
    const userId = req.user?._id;
    const agents = await Agent.find({ userId });

    return res.status(200).json(agents);
  } catch (error) {
    return res.status(500).json({ message: `get all agents error ${error}` });
  }
};

export const getAgentById = async (req, res) => {
  try {
    const userId = req.user?._id;
    const agent = await Agent.findOne({ _id: req.params.id, userId });
    if (!agent) {
      return res.status(404).json({ message: "Agent not found" });
    }
    return res.status(200).json(agent);
  } catch (error) {
    return res.status(500).json({ message: `get agent by id error ${error}` });
  }
};

export const deleteAgent = async (req, res) => {
  try {
    const userId = req.user?._id;
    const agent = await Agent.findOneAndDelete({ _id: req.params.id, userId });
    if (!agent) {
      return res.status(404).json({ message: "Agent not found" });
    }

    await KnowledgeChunk.deleteMany({ userId, agentId: String(agent._id) });

    return res.status(200).json(agent);
  } catch (error) {
    return res.status(500).json({ message: `delete agent error ${error}` });
  }
};