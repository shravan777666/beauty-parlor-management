import React from 'react';
import {
  Box,
  Typography,
  Paper,
  CircularProgress,
  Container
} from '@mui/material';
import { useAuth } from '../../contexts/AuthContext';

const WaitingApproval = () => {
  const { user } = useAuth();

  return (
    <Container maxWidth="sm">
      <Box
        sx={{
          minHeight: '80vh',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          textAlign: 'center'
        }}
      >
        <Paper elevation={3} sx={{ p: 4, width: '100%' }}>
          <CircularProgress size={60} sx={{ mb: 3 }} />
          <Typography variant="h4" gutterBottom>
            Waiting for Approval
          </Typography>
          <Typography variant="body1" color="text.secondary" paragraph>
            Thank you for completing your salon profile setup. Your application is currently under review by our admin team.
          </Typography>
          <Typography variant="body1" color="text.secondary" paragraph>
            We'll notify you via email ({user?.email}) once your application has been reviewed.
          </Typography>
          <Typography variant="body2" color="text.secondary">
            This usually takes 1-2 business days. Please be patient.
          </Typography>
        </Paper>
      </Box>
    </Container>
  );
};

export default WaitingApproval;
