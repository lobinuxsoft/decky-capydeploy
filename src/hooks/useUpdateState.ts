/**
 * useUpdateState - Subscribes a component to the shared update state in
 * ../updater (panel at the top + "Check for updates" button).
 */

import { useEffect, useState } from "react";
import { getUpdateState, subscribeUpdateState, type UpdateState } from "../updater";

export function useUpdateState(): UpdateState {
  const [state, setState] = useState(getUpdateState);
  useEffect(() => {
    // Catch changes made between the first render and subscribing.
    setState(getUpdateState());
    return subscribeUpdateState(() => setState(getUpdateState()));
  }, []);
  return state;
}
