import { Box, Button, TextField, Typography } from "@mui/material";
import * as React from "react";
import { useNavigate } from "react-router-dom";
import Logo from "../../../assets/radarctlogo.svg";

export default React.memo(() => {
    const navigate = useNavigate();
    const [sessionId, setSessionId] = React.useState("");

    const connect = () => {
        if (sessionId) {
            navigate(`/session/${encodeURIComponent(sessionId)}`);
        }
    };

    return (
        <Box
            sx={{
                height: "100%",
                width: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                p: 2,
            }}
        >
            <Box
                sx={{
                    width: 340,
                    maxWidth: "100%",
                    display: "flex",
                    flexDirection: "column",
                    gap: 2,
                    p: 3,

                    borderRadius: 0,
                    border: "1px solid",
                    borderColor: "divider",
                    backgroundColor: "rgba(16, 18, 23, .72)",
                    backdropFilter: "blur(16px)",
                    boxShadow: "0 24px 64px rgba(0, 0, 0, .45)",
                }}
            >
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
                    <Logo width={34} height={34} />
                    <Box>
                        <Typography sx={{ fontSize: 12, fontWeight: 700, letterSpacing: ".1em" }}>
                            VALTHRUN
                            <Box component="span" sx={{ color: "text.secondary", ml: .75 }}>RADAR</Box>
                        </Typography>
                        <Typography variant="caption" sx={{ color: "text.secondary" }}>
                            External radar viewer
                        </Typography>
                    </Box>
                </Box>

                <Typography variant="h5">Connect to a session</Typography>

                <TextField
                    value={sessionId}
                    onChange={event => setSessionId(event.target.value)}
                    onKeyDown={event => event.key === "Enter" && connect()}
                    placeholder="Session ID"
                    size="small"
                    fullWidth
                />

                <Button variant="contained" onClick={connect} disabled={sessionId === ""} fullWidth>
                    Connect
                </Button>
            </Box>
        </Box>
    );
});
