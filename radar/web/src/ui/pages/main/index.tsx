import { Box, Button, TextField, Typography } from "@mui/material";
import * as React from "react";
import { useNavigate } from "react-router-dom";
import Logo from "../../../assets/radarctlogo.svg";
import { kUiTokens } from "../../theme";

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
                    width: 380,
                    maxWidth: "100%",
                    display: "flex",
                    flexDirection: "column",
                    gap: 1.5,
                    p: 2.5,

                    borderRadius: 0,
                    border: "1px solid",
                    borderColor: kUiTokens.panelBorder,
                    backgroundColor: "#070b08",
                }}
            >
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
                    <Logo width={28} height={28} />
                    <Box>
                        <Typography sx={{ fontSize: 12, fontWeight: 700, letterSpacing: ".06em", color: "primary.main" }}>
                            valthrun
                            <Box component="span" sx={{ color: "text.secondary" }}>::radar</Box>
                        </Typography>
                        <Typography variant="caption" sx={{ color: "text.secondary" }}>
                            external radar viewer
                        </Typography>
                    </Box>
                </Box>

                <Typography sx={{ fontSize: 11.5, color: "text.secondary", mt: 0.5 }}>
                    $ connect --session
                </Typography>

                <TextField
                    value={sessionId}
                    onChange={event => setSessionId(event.target.value)}
                    onKeyDown={event => event.key === "Enter" && connect()}
                    placeholder="session id"
                    size="small"
                    fullWidth
                    autoFocus
                />

                <Button variant="contained" onClick={connect} disabled={sessionId === ""} fullWidth sx={{ fontSize: 11 }}>
                    [ connect ]
                </Button>
            </Box>
        </Box>
    );
});
