import React, { useState, useEffect } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Button,
  TextField,
  Box,
  Typography,
  Pagination,
  Switch
} from '@mui/material';
import { adminService } from '../../services/admin';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const ManageSalons = () => {
  const [salons, setSalons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetchSalons();
  }, [page, search]);

  const fetchSalons = async () => {
    try {
      setLoading(true);
      const response = await adminService.getAllSalons({ page, search, limit: 10 });
      setSalons(response.salons || []); // Access the salons array directly from response
      setTotalPages(response.totalPages);
    } catch (error) {
      console.error('Error fetching salons:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (salonId, isActive) => {
    try {
      await adminService.updateSalonStatus(salonId, { isActive: !isActive });
      fetchSalons();
    } catch (error) {
      console.error('Error updating salon status:', error);
    }
  };

  const handleDeleteSalon = async (salonId) => {
    if (window.confirm('Are you sure you want to delete this salon?')) {
      try {
        await adminService.deleteSalon(salonId);
        fetchSalons();
      } catch (error) {
        console.error('Error deleting salon:', error);
      }
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <Box p={3}>
      <Typography variant="h4" gutterBottom>
        Manage Salons
      </Typography>

      <Box mb={3}>
        <TextField
          label="Search Salons"
          variant="outlined"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          fullWidth
        />
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Salon Name</TableCell>
              <TableCell>Owner</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Contact</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {salons && salons.map((salon) => (
              <TableRow key={salon._id}>
                <TableCell>{salon.salonName}</TableCell>
                <TableCell>{salon.ownerName}</TableCell>
                <TableCell>{salon.email}</TableCell>
                <TableCell>{salon.contactNumber}</TableCell>
                <TableCell>
                  <Switch
                    checked={salon.isActive}
                    onChange={() => handleStatusChange(salon._id, salon.isActive)}
                  />
                </TableCell>
                <TableCell>
                  <Button
                    variant="contained"
                    color="error"
                    onClick={() => handleDeleteSalon(salon._id)}
                  >
                    Delete
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Box mt={2} display="flex" justifyContent="center">
        <Pagination
          count={totalPages}
          page={page}
          onChange={(e, value) => setPage(value)}
        />
      </Box>
    </Box>
  );
};

export default ManageSalons;