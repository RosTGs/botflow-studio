export const findStartNode = (nodes) => {
  return (nodes.find(n => n.data.isEntrypoint) || nodes[0]);
};

export const executeStep = (
  currentNodeId,
  userInput, // Button text or typed text
  nodes,
  edges
) => {
  // 1. Find outgoing edges from current node
  const outgoingEdges = edges.filter(e => e.source === currentNodeId);

  // 2. Determine target based on condition
  let targetEdge;

  // Priority 1: Exact button match in condition (e.g. btn == 'Yes')
  targetEdge = outgoingEdges.find(e => {
    if (!e.label) return false;
    const paymentMatch = (e.label).match(/payment_status\s*==\s*['"](paid|pending|failed)['"]/);
    if (paymentMatch) {
      return userInput === `__payment:${paymentMatch[1]}__`;
    }
    const match = (e.label).match(/btn\s*==\s*['"](.*)['"]/);
    if (match) {
      return match[1] === userInput;
    }
    return false;
  });

  // Priority 2: Empty label or 'default' (Fallthrough)
  if (!targetEdge) {
    targetEdge = outgoingEdges.find(e => !e.label || (e.label).trim() === '');
  }

  if (!targetEdge) {
    return { nextNodeId: null, nodeData: null };
  }

  const nextNode = nodes.find(n => n.id === targetEdge.target);

  return {
    nextNodeId: nextNode ? nextNode.id : null,
    nodeData: nextNode ? nextNode.data : null
  };
};
