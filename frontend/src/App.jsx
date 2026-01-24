import { useState, useEffect, useRef } from 'react';
import {
  Box, Container, Paper, TextField, IconButton, Typography,
  List, ListItem, CircularProgress, AppBar, Toolbar, Avatar, Collapse, Button
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import PersonIcon from '@mui/icons-material/Person';
import axios from 'axios';

const App = () => {
  const [messages, setMessages] = useState([
    { text: "שלום! אני סוכן הבינה המלאכותית של נאופארם. במה אוכל לעזור היום?", sender: 'ai' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const [pendingApproval, setPendingApproval] = useState(null);

  // גלילה אוטומטית לסוף הצ'אט
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(scrollToBottom, [messages]);

  const handleSend = async () => {
    console.log("handleSend");

    if (!input.trim()) return;

    const userMsg = { text: input, sender: 'user' };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      // קריאה ל-Backend שבנינו
      const response = await axios.post('http://localhost:5000/api/chat', {
        message: input,
        threadId: "user-session-1" // לניהול זיכרון ב-LangGraph
      });
      console.log("response:", response.data);

      if (response.data.status === "PENDING_APPROVAL") {
        console.log("Pending approval needed");
        setPendingApproval(response.data);
      } else {
        console.log("Received AI response");   
        const aiMsg = { text: response.data.reply, sender: 'ai' };
        setMessages(prev => [...prev, aiMsg]);
      }
    } catch (error) {
      console.error("Frontend Error:", error);
      setMessages(prev => [...prev, { text: "מצטער, חלה שגיאה בחיבור לשרת. וודאי שה-Backend רץ.", sender: 'ai' }]);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    console.log("handleApprove");

    setLoading(true);
    const response = await axios.post('http://localhost:5000/api/approve', { threadId: pendingApproval.threadId });
    setMessages(prev => [...prev, { text: response.data.reply, sender: 'ai' }]);
    setLoading(false);
    setPendingApproval(null);
  };

  return (
    <Box sx={{
      display: 'flex', flexDirection: 'column', height: '100vh',
      bgcolor: '#f0f2f5', direction: 'rtl'
    }}>
      {/* Header מקצועי */}
      <AppBar position="static" sx={{ bgcolor: '#1a237e', elevation: 2 }}>
        <Toolbar>
          <SmartToyIcon sx={{ ml: 2 }} />
          <Typography variant="h6" component="div" sx={{ flexGrow: 1, fontWeight: 'bold' }}>
            Neo-Ops Intelligence Agent
          </Typography>
        </Toolbar>
      </AppBar>

      {/* אזור ההודעות */}
      <Container maxWidth="md" sx={{ flexGrow: 1, overflowY: 'auto', py: 3, display: 'flex', flexDirection: 'column' }}>
        <Paper elevation={0} sx={{ p: 2, borderRadius: 3, bgcolor: 'transparent' }}>
          <List>
            {messages.map((msg, index) => (
              <ListItem key={index} sx={{
                flexDirection: 'column',
                alignItems: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                mb: 2
              }}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 0.5 }}>
                  <Typography variant="caption" sx={{ mx: 1, color: 'text.secondary' }}>
                    {msg.sender === 'user' ? 'את/ה' : 'Neopharm AI'}
                  </Typography>
                  <Avatar sx={{
                    width: 30, height: 30,
                    bgcolor: msg.sender === 'user' ? '#3f51b5' : '#009688'
                  }}>
                    {msg.sender === 'user' ? <PersonIcon fontSize="small" /> : <SmartToyIcon fontSize="small" />}
                  </Avatar>
                </Box>
                <Paper sx={{
                  p: 2,
                  borderRadius: msg.sender === 'user' ? '20px 0px 20px 20px' : '0px 20px 20px 20px',
                  bgcolor: msg.sender === 'user' ? '#1a237e' : 'white',
                  color: msg.sender === 'user' ? 'white' : 'text.primary',
                  boxShadow: '0px 2px 5px rgba(0,0,0,0.05)',
                  maxWidth: '85%',
                  whiteSpace: 'pre-line' // שומר על ירידות שורה
                }}>
                  {console.log('msg.text:', msg.text, typeof msg.text)}
                  <Typography variant="body1">{msg.text}</Typography>
                </Paper>
              </ListItem>
            ))}
            {loading && (
              <Box sx={{ display: 'flex', alignItems: 'center', mt: 2 }}>
                <CircularProgress size={20} sx={{ ml: 1 }} />
                <Typography variant="caption" color="text.secondary">הסוכן חושב ומנתח נתונים...</Typography>
              </Box>
            )}
            <div ref={messagesEndRef} />
          </List>
        </Paper>
        {/* הודעת אישור שאילתה */}

        <Collapse in={!!pendingApproval}>

          <Paper sx={{ p: 2, border: '2px solid #ed6c02', bgcolor: '#fff4e5', mt: 2 }}>

            <Typography variant="subtitle2" color="warning.main">אישור פעולת סוכן ({pendingApproval?.toolName}):</Typography>

            <Box sx={{ bgcolor: '#1e1e1e', color: '#4fc3f7', p: 1.5, borderRadius: 1, my: 1, fontFamily: 'monospace' }}>

              {pendingApproval?.query}

            </Box>

            <Button variant="contained" color="warning" onClick={handleApprove} disabled={loading}>

              אשר הרצת שאילתה

            </Button>

          </Paper>

        </Collapse>
      </Container>

      {/* אזור הקלט */}
      <Box sx={{ bgcolor: 'white', p: 2, borderTop: '1px solid #ddd' }}>
        <Container maxWidth="md">
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <TextField
              fullWidth
              variant="outlined"
              placeholder="שאלי אותי על מלאי, הזמנות או נהלים לוגיסטיים..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSend()}
              disabled={loading}
              sx={{
                "& .MuiOutlinedInput-root": { borderRadius: 5 }
              }}
            />
            <IconButton
              color="primary"
              onClick={handleSend}
              disabled={loading || !input.trim()}
              sx={{
                mr: 1, bgcolor: '#1a237e', color: 'white',
                '&:hover': { bgcolor: '#303f9f' },
                '&.Mui-disabled': { bgcolor: '#e0e0e0' }
              }}
            >
              <SendIcon />
            </IconButton>
          </Box>
        </Container>
      </Box>
    </Box>
  );
};

export default App;