import { Box, Typography } from "@mui/material";
import * as React from "react";
import { useParams } from "react-router-dom";
import { SubscriberClientProvider, useSubscriberClient } from "../../../components/connection";
import { SessionHeader } from "../../../components/layout/session-header";
import ModalSettings from "./modal-settings";
import { RadarRenderer } from "./radar";

const kServerUrl: string | null = process.env.SERVER_URL;
const getEndpointUrl = () => {
    if (typeof kServerUrl === "string") {
        return kServerUrl;
    }

    const urlSearch = new URLSearchParams(location.search ?? "");
    if (urlSearch.has("endpoint")) {
        return urlSearch.get("endpoint");
    }

    const parts = [];
    if (location.protocol === "https:") {
        parts.push("wss://");
    } else {
        parts.push("ws://");
    }
    parts.push(location.hostname);
    if (location.port) {
        parts.push(`:${location.port}`);
    }
    parts.push("/subscribe");

    return parts.join("");
}

export default React.memo(() => {
    const targetUrl = React.useMemo(getEndpointUrl, []);

    return (
        <Box
            sx={{
                height: "100%",
                width: "100%",

                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
            }}
        >
            <SubscriberClientProvider address={targetUrl}>
                <ClientStateNew />
                <ClientStateConnecting />
                <ClientStateFailed />
                <ClientStateConnected />
                <ClientStateDisconnected />
            </SubscriberClientProvider>
        </Box>
    );
});

const useSubscriberClientState = () => {
    const client = useSubscriberClient();
    const [state, setState] = React.useState(() => client.getState());
    React.useEffect(() => client.events.on("state_changed", (newState) => setState(newState)), [client]);
    return state;
};

const ClientStateNew = React.memo(() => {
    const client = useSubscriberClient();
    const { state } = useSubscriberClientState();
    const { sessionId } = useParams() as any;

    React.useEffect(() => {
        if (state !== "new") {
            return;
        }

        client.connect(sessionId);
    }, [client, state]);

    if (state !== "new") {
        return null;
    }

    if (!sessionId) {
        return <StatusLine color="error.main">! missing session id in url</StatusLine>;
    }

    return null;
});

const StatusLine = React.memo((props: { color?: string, children: React.ReactNode }) => (
    <Box sx={{ alignSelf: "center", px: 2 }}>
        <Typography
            sx={{
                fontSize: 12.5,
                color: props.color ?? "text.primary",
                textAlign: "center",
                whiteSpace: "pre-wrap",
            }}
        >
            {props.children}
        </Typography>
    </Box>
));

const ClientStateConnecting = React.memo(() => {
    const { state } = useSubscriberClientState();
    if (state !== "connecting") {
        return null;
    }

    return (
        <StatusLine>
            <Box component="span" sx={{ color: "primary.main" }}>&gt;</Box> connecting_
        </StatusLine>
    );
});

const ClientStateFailed = React.memo(() => {
    const state = useSubscriberClientState();
    if (state.state !== "failed") {
        return;
    }

    return (
        <StatusLine color="error.main">
            ! connection error{"\n"}
            <Box component="span" sx={{ color: "text.secondary" }}>{state.reason}</Box>
        </StatusLine>
    );
});

const ClientStateDisconnected = React.memo(() => {
    const state = useSubscriberClientState();
    if (state.state !== "disconnected") {
        return;
    }

    return (
        <StatusLine>
            <Box component="span" sx={{ color: "primary.main" }}>&gt;</Box> session closed
        </StatusLine>
    );
});

const ClientStateConnected = React.memo(() => {
    const state = useSubscriberClientState();

    if (state.state !== "connected") {
        return;
    }

    return (
        <Box
            sx={{
                height: "100%",
                width: "100%",
                display: "flex",
                flexDirection: "column",
                minHeight: 0,
            }}
        >
            <SessionHeader />
            <Box sx={{ flex: 1, minHeight: 0, position: "relative" }}>
                <RadarRenderer />
            </Box>
            <ModalSettings />
        </Box>
    );
});
