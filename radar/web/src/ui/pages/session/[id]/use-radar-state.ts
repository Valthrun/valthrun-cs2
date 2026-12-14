import * as React from "react";
import { kDefaultRadarState } from "../../../../backend/connection";
import { RadarState } from "../../../../backend/definitions";
import { useSubscriberClient } from "../../../components/connection";
import { shallowEqual } from "../../../utils/compare";

const kUninitialized = Symbol("uninitialized");

export const useRadarState = <V>(selector: (state: RadarState) => V): V => {
    const internalState = React.useRef<{ value: V | typeof kUninitialized, selector: any }>({ value: kUninitialized, selector });
    const [_versionId, setVersionId] = React.useState(0);
    const subscriber = useSubscriberClient();

    if (internalState.current.selector !== selector || internalState.current.value === kUninitialized) {
        internalState.current = {
            selector,
            value: selector(subscriber.getCurrentRadarState() ?? kDefaultRadarState)
        }
    }

    React.useEffect(() => {
        return subscriber.events.on("radar.state", state => {
            const newValue = selector(state);
            if (shallowEqual(internalState.current.value, newValue)) {
                return;
            }

            internalState.current.value = newValue;
            setVersionId(versionId => versionId + 1);
        });
    }, [selector, subscriber]);

    return internalState.current.value as V;
};
