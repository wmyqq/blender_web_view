// Ephemeral UI state only. A workspace switch selects another branch; it
// does not copy, clear or persist another workspace's panel state.
export function createWorkspaceState() {
  const panels = () => ({
    outliner: { filter: '', collapsed: [] },
    properties: { category: 'object' },
  });
  return {
    Layout: { ...panels(), timeline: { frame: 1 } },
    Modeling: { ...panels(), timeline: null },
  };
}

// The action describes presentation state, not a Blender command. Bad
// inputs and unchanged values keep the same state identity.
export function updateWorkspaceState(state, workspace, action) {
  if ((workspace !== 'Layout' && workspace !== 'Modeling') || !action) return state;
  const current = state[workspace];
  const { type, value, id } = action;
  switch (type) {
    case 'outliner.filter': {
      if (typeof value !== 'string' || value === current.outliner.filter) return state;
      return { ...state, [workspace]: { ...current, outliner: { ...current.outliner, filter: value } } };
    }
    case 'outliner.toggle': {
      if (typeof id !== 'string' || !id.trim()) return state;
      const previous = current.outliner.collapsed;
      const collapsed = previous.includes(id) ? previous.filter(key => key !== id) : [...previous, id];
      return { ...state, [workspace]: { ...current, outliner: { ...current.outliner, collapsed } } };
    }
    case 'properties.category': {
      if (typeof value !== 'string' || !value.trim() || value === current.properties.category) return state;
      return { ...state, [workspace]: { ...current, properties: { category: value } } };
    }
    case 'timeline.frame': {
      // The mock timeline widget owns its displayed start/end bounds.
      if (!current.timeline || !Number.isSafeInteger(value) || value === current.timeline.frame) return state;
      return { ...state, [workspace]: { ...current, timeline: { frame: value } } };
    }
    default:
      return state;
  }
}
