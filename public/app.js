document.addEventListener('DOMContentLoaded', () => {

    // --- Global Location Logic ---
    const storedLocation = localStorage.getItem('userLocation');

    // index.html specific logic
    const locationSection = document.getElementById('locationSection');
    const actionButtons = document.getElementById('actionButtons');
    const userLocationInput = document.getElementById('userLocation');
    const saveLocationBtn = document.getElementById('saveLocationBtn');
    const displayUserLoc = document.getElementById('displayUserLoc');
    const changeLocBtn = document.getElementById('changeLocBtn');

    if (locationSection && actionButtons) {
        if (storedLocation) {
            locationSection.classList.add('hidden');
            actionButtons.classList.remove('hidden');
            displayUserLoc.innerText = storedLocation;
        }

        saveLocationBtn.addEventListener('click', () => {
            const loc = userLocationInput.value;
            if (loc) {
                localStorage.setItem('userLocation', loc);
                locationSection.classList.add('hidden');
                actionButtons.classList.remove('hidden');
                displayUserLoc.innerText = loc;
            } else {
                alert('Please select a valid district from the dropdown.');
            }
        });

        changeLocBtn.addEventListener('click', (e) => {
            e.preventDefault();
            localStorage.removeItem('userLocation');
            actionButtons.classList.add('hidden');
            locationSection.classList.remove('hidden');
            userLocationInput.value = '';
        });
    }

    // Logic for add.html
    const complaintForm = document.getElementById('complaintForm');
    if (complaintForm) {
        // Find both district and place inputs since district is now the main location
        const placeNameInput = document.getElementById('place_name');
        const districtNameInput = document.getElementById('district_name');

        if (districtNameInput && storedLocation) {
            districtNameInput.value = storedLocation;
            districtNameInput.readOnly = true;
            districtNameInput.style.opacity = '0.7';
        } else if (!storedLocation) {
            alert('Please select a district on the home page first.');
            window.location.href = 'index.html';
        }
        complaintForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const submitBtn = document.getElementById('submitBtn');
            const originalText = submitBtn.innerText;
            submitBtn.innerText = 'Submitting...';
            submitBtn.disabled = true;

            const formData = new FormData(complaintForm);

            try {
                const response = await fetch('/api/complaints', {
                    method: 'POST',
                    body: formData
                });
                const result = await response.json();

                if (result.success) {
                    complaintForm.style.display = 'none';
                    const modal = document.getElementById('resultModal');
                    modal.classList.remove('hidden');
                } else {
                    alert('Error submitting complaint: ' + (result.error || 'Unknown error'));
                }
            } catch (err) {
                console.error(err);
                alert('Connection error. Please try again later.');
            } finally {
                submitBtn.innerText = originalText;
                submitBtn.disabled = false;
            }
        });
    }

    // Logic for track.html - Loading all complaints
    const complaintsList = document.getElementById('complaintsList');
    if (complaintsList) {
        loadComplaints();
    }

    async function loadComplaints() {
        if (!storedLocation) {
            complaintsList.innerHTML = '<p class="error-msg">Location not set. Please go back to Home and set your location.</p>';
            return;
        }
        try {
            const response = await fetch(`/api/complaints?location=${encodeURIComponent(storedLocation)}`);
            const result = await response.json();

            if (result.success) {
                renderComplaints(result.data);
            } else {
                complaintsList.innerHTML = '<p class="error-msg">Failed to load complaints.</p>';
            }
        } catch (err) {
            console.error(err);
            complaintsList.innerHTML = '<p class="error-msg">Connection error. Please try again later.</p>';
        }
    }

    function renderComplaints(complaints) {
        if (complaints.length === 0) {
            complaintsList.innerHTML = '<p>No complaints filed yet.</p>';
            return;
        }

        let html = '';
        complaints.forEach(c => {
            const dateObj = new Date(c.created_at);
            const day = String(dateObj.getDate()).padStart(2, '0');
            const month = String(dateObj.getMonth() + 1).padStart(2, '0');
            const year = dateObj.getFullYear();

            let hour = dateObj.getHours();
            const ampm = hour >= 12 ? 'PM' : 'AM';
            hour = hour % 12;
            hour = hour ? hour : 12; // the hour '0' should be '12'

            const displayDate = `${day}/${month}/${year}, ${hour} ${ampm}`;

            const photoHtml = c.photo_path ? `<img src="${c.photo_path}" alt="Complaint Photo" style="width: 100%; height: 150px; object-fit: cover; border-radius: 8px; margin-top: 10px;">` : '';

            html += `
                <div class="complaint-card glass-panel" style="padding: 20px; margin-bottom: 20px; position: relative;">
                    <div style="display: flex; justify-content: flex-end; align-items: center; margin-bottom: 15px;">
                        <small style="color: var(--text-secondary);">${displayDate}</small>
                    </div>
                    <h3 style="margin-bottom: 10px;">${c.district_name} - ${c.area}</h3>
                    <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 15px;">
                        Place: ${c.place_name} | Pincode: ${c.pincode}
                    </p>
                    <p><strong>Reason:</strong> ${c.reason}</p>
                    ${c.suggestion ? `<p class="mt-2"><strong>Suggestion:</strong> ${c.suggestion}</p>` : ''}
                    ${photoHtml}
                    <div style="display: flex; gap: 10px; margin-top: 15px;">
                        <button class="btn secondary-btn edit-btn" style="padding: 8px 15px; font-size: 0.9rem;" 
                            data-id="${c.id}" 
                            data-reason="${c.reason.replace(/"/g, '&quot;')}" 
                            data-suggestion="${(c.suggestion || '').replace(/"/g, '&quot;')}">
                            Edit
                        </button>
                        <button class="btn delete-btn" style="padding: 8px 15px; font-size: 0.9rem; background: var(--primary-color); color: white; border: none; border-radius: 50px; cursor: pointer;" 
                            data-id="${c.id}">
                            Delete
                        </button>
                    </div>
                </div>
            `;
        });

        complaintsList.innerHTML = html;

        // Add event listeners to newly created Edit buttons
        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.target.getAttribute('data-id');
                const reason = e.target.getAttribute('data-reason');
                const suggestion = e.target.getAttribute('data-suggestion');
                openEditModal(id, reason, suggestion);
            });
        });

        // Add event listeners to newly created Delete buttons
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const id = e.target.getAttribute('data-id');
                if (confirm('Are you sure you want to delete this complaint?')) {
                    try {
                        const response = await fetch(`/api/complaints/${id}`, {
                            method: 'DELETE'
                        });
                        const result = await response.json();
                        if (result.success) {
                            loadComplaints();
                        } else {
                            alert('Failed to delete complaint.');
                        }
                    } catch (err) {
                        console.error(err);
                        alert('Connection error. Could not delete.');
                    }
                }
            });
        });
    }

    // Modal logic
    const editModal = document.getElementById('editModal');
    const modalOverlay = document.getElementById('modalOverlay');
    const closeModalBtn = document.getElementById('closeModalBtn');
    const updateForm = document.getElementById('updateForm');

    function openEditModal(id, reason, suggestion) {
        document.getElementById('editId').value = id;
        document.getElementById('editReason').value = reason;
        document.getElementById('editSuggestion').value = suggestion;

        editModal.classList.remove('hidden');
        modalOverlay.classList.remove('hidden');
    }

    function closeEditModal() {
        editModal.classList.add('hidden');
        modalOverlay.classList.add('hidden');
        document.getElementById('updateSuccess').classList.add('hidden');
    }

    if (closeModalBtn) {
        closeModalBtn.addEventListener('click', closeEditModal);
        modalOverlay.addEventListener('click', closeEditModal);
    }

    if (updateForm) {
        updateForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const updateBtn = document.getElementById('updateBtn');
            const originalText = updateBtn.innerText;
            updateBtn.innerText = 'Saving...';
            updateBtn.disabled = true;

            const complaintId = document.getElementById('editId').value;
            const reason = document.getElementById('editReason').value;
            const suggestion = document.getElementById('editSuggestion').value;
            const successMsg = document.getElementById('updateSuccess');

            try {
                const response = await fetch(`/api/complaints/${complaintId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ reason, suggestion })
                });
                const result = await response.json();

                if (result.success) {
                    successMsg.classList.remove('hidden');
                    // Reload complaints after small delay
                    setTimeout(() => {
                        closeEditModal();
                        loadComplaints();
                    }, 1500);
                } else {
                    alert('Error updating complaint.');
                }
            } catch (err) {
                console.error(err);
                alert('Connection error.');
            } finally {
                updateBtn.innerText = originalText;
                updateBtn.disabled = false;
            }
        });
    }

});
