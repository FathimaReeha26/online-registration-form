$(function () {
    const $form = $('#hackathon-form');
    const $formSection = $('#form-section');
    const $resultSection = $('#result-section');
    const $generalError = $('#general-error');
    const $submitBtn = $('#submit-btn');
    const $teamSize = $('#team_size');

    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const NAME_REGEX = /^[A-Za-z\s]{2,60}$/;
    const MOBILE_REGEX = /^[6-9]\d{9}$/;

    /**
     * Escape HTML entities before inserting user-supplied text into DOM.
     */
    function escapeHtml(value) {
        if (value === null || value === undefined) {
            return '';
        }
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    /**
     * Display or clear an inline error for a specific field.
     */
    function setFieldError(fieldName, message) {
        const $errorEl = $('[data-error-for="' + fieldName + '"]');
        const $inputEl = $('[name="' + fieldName + '"]');

        if (message) {
            $errorEl.text(message);
            $inputEl.addClass('field-invalid').attr('aria-invalid', 'true');
        } else {
            $errorEl.text('');
            $inputEl.removeClass('field-invalid').removeAttr('aria-invalid');
        }
    }

    /**
     * Clear all inline field errors and general alert banner.
     */
    function clearAllErrors() {
        $('.error-text').text('');
        $('.field-invalid').removeClass('field-invalid').removeAttr('aria-invalid');
        $generalError.prop('hidden', true).text('');
    }

    /**
     * Show or hide member blocks based on selected team size (2, 3, or 4).
     */
    function updateMemberBlocks() {
        const size = parseInt($teamSize.val(), 10) || 2;

        $('.member-block').each(function () {
            const memberNum = parseInt($(this).data('member'), 10);
            const isVisible = memberNum <= size;

            $(this).prop('hidden', !isVisible);

            if (!isVisible) {
                // Clear errors on hidden member fields
                setFieldError('member' + memberNum + '_name', '');
                setFieldError('member' + memberNum + '_email', '');
                setFieldError('member' + memberNum + '_skills', '');
            }
        });
    }

    /**
     * Validate all visible/required fields and return the first invalid element (or null).
     */
    function validateForm() {
        clearAllErrors();
        let firstInvalid = null;

        function recordError(fieldName, message, focusSelector) {
            setFieldError(fieldName, message);
            if (!firstInvalid) {
                firstInvalid = $(focusSelector || '[name="' + fieldName + '"]').first();
            }
        }

        // Team details
        const teamName = $.trim($('#team_name').val());
        if (teamName.length < 2 || teamName.length > 40) {
            recordError('team_name', 'Team name must be between 2 and 40 characters.');
        }

        const projectIdea = $.trim($('#project_idea').val());
        if (projectIdea.length > 300) {
            recordError('project_idea', 'Project idea must be 300 characters or fewer.');
        }

        const track = $.trim($('#track').val());
        if (!track) {
            recordError('track', 'Please select a hackathon track.');
        }

        const teamSize = parseInt($teamSize.val(), 10);
        if (![2, 3, 4].includes(teamSize)) {
            recordError('team_size', 'Please choose a valid team size (2, 3, or 4).');
        }

        // Team lead
        const leadName = $.trim($('#lead_name').val());
        if (!NAME_REGEX.test(leadName)) {
            recordError('lead_name', 'Enter a valid full name (2 to 60 letters).');
        }

        const college = $.trim($('#college').val());
        if (college.length < 2 || college.length > 120) {
            recordError('college', 'Please enter your college or organisation (2 to 120 characters).');
        }

        const leadEmail = $.trim($('#lead_email').val());
        if (!EMAIL_REGEX.test(leadEmail)) {
            recordError('lead_email', 'Please enter a valid email address.');
        }

        const mobile = $.trim($('#mobile').val());
        if (!MOBILE_REGEX.test(mobile)) {
            recordError('mobile', 'Mobile number must be 10 digits starting with 6, 7, 8, or 9.');
        }

        const portfolioUrl = $.trim($('#portfolio_url').val());
        if (portfolioUrl !== '' && !portfolioUrl.startsWith('https://')) {
            recordError('portfolio_url', 'Link must start with https://');
        }

        // Track emails across team to prevent duplicates
        const seenEmails = new Set();
        if (EMAIL_REGEX.test(leadEmail)) {
            seenEmails.add(leadEmail.toLowerCase());
        }

        // Visible team members
        for (let i = 2; i <= teamSize; i++) {
            const $block = $('.member-block[data-member="' + i + '"]');
            if ($block.prop('hidden')) {
                continue;
            }

            const nameKey = 'member' + i + '_name';
            const emailKey = 'member' + i + '_email';
            const mName = $.trim($('[name="' + nameKey + '"]').val());
            const mEmail = $.trim($('[name="' + emailKey + '"]').val());

            if (!NAME_REGEX.test(mName)) {
                recordError(nameKey, 'Enter a valid name (2 to 60 letters).');
            }

            if (!EMAIL_REGEX.test(mEmail)) {
                recordError(emailKey, 'Please enter a valid email address.');
            } else {
                const lower = mEmail.toLowerCase();
                if (seenEmails.has(lower)) {
                    recordError(emailKey, 'Duplicate email: each team member must have a unique email.');
                } else {
                    seenEmails.add(lower);
                }
            }
        }

        // Skills checkboxes
        if ($('input[name="skills[]"]:checked').length === 0) {
            recordError('skills', 'Please select at least one team skill.', '#skills-group input[type="checkbox"]');
        }

        // Confirmation checkbox
        if (!$('#rules_agreed').is(':checked')) {
            recordError('rules_agreed', 'You must confirm that all members agree to the event rules.');
        }

        return firstInvalid;
    }

    /**
     * Render formatted receipt HTML from sanitised server response.
     */
    function renderReceipt(response) {
        const d = response.data;

        const skillsHtml = (d.skills || []).map(function (skill) {
            return '<span class="skill-tag">' + escapeHtml(skill) + '</span>';
        }).join('');

        const membersRows = (d.members || []).map(function (m, idx) {
            const skillsText = m.skills ? escapeHtml(m.skills) : '<em>None listed</em>';
            return '<tr>' +
                '<th>Member ' + (idx + 2) + '</th>' +
                '<td><strong>' + escapeHtml(m.name) + '</strong> (' + escapeHtml(m.email) + ')<br>' +
                '<small>Skills: ' + skillsText + '</small></td>' +
                '</tr>';
        }).join('');

        const ideaHtml = d.project_idea
            ? escapeHtml(d.project_idea).replace(/\n/g, '<br>')
            : '<em>Not provided</em>';

        const portfolioHtml = d.portfolio_url
            ? '<a href="' + escapeHtml(d.portfolio_url) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(d.portfolio_url) + '</a>'
            : '<em>Not provided</em>';

        $('#receipt-ref').text(response.reference);
        $('#receipt-time').text(response.submittedAt);

        const html =
            '<div class="receipt-section">' +
                '<h3>Team</h3>' +
                '<table class="receipt-table">' +
                    '<tr><th>Team Name</th><td>' + escapeHtml(d.team_name) + '</td></tr>' +
                    '<tr><th>Team Size</th><td>' + escapeHtml(d.team_size) + ' Members</td></tr>' +
                    '<tr><th>Project Idea</th><td>' + ideaHtml + '</td></tr>' +
                '</table>' +
            '</div>' +
            '<div class="receipt-section">' +
                '<h3>Track and skills</h3>' +
                '<table class="receipt-table">' +
                    '<tr><th>Selected Track</th><td>' + escapeHtml(d.track) + '</td></tr>' +
                    '<tr><th>Team Skills</th><td><div class="skill-tags">' + skillsHtml + '</div></td></tr>' +
                '</table>' +
            '</div>' +
            '<div class="receipt-section">' +
                '<h3>Members</h3>' +
                '<table class="receipt-table">' +
                    '<tr><th>Member 1 (Lead)</th><td><strong>' + escapeHtml(d.lead_name) + '</strong> (' + escapeHtml(d.lead_email) + ')</td></tr>' +
                    membersRows +
                '</table>' +
            '</div>' +
            '<div class="receipt-section">' +
                '<h3>Lead contact</h3>' +
                '<table class="receipt-table">' +
                    '<tr><th>College / Organisation</th><td>' + escapeHtml(d.college) + '</td></tr>' +
                    '<tr><th>Email</th><td>' + escapeHtml(d.lead_email) + '</td></tr>' +
                    '<tr><th>Mobile</th><td>' + escapeHtml(d.mobile) + '</td></tr>' +
                    '<tr><th>GitHub / Portfolio</th><td>' + portfolioHtml + '</td></tr>' +
                '</table>' +
            '</div>';

        $('#receipt-body').html(html);
    }

    // Live character counter for project idea
    $('#project_idea').on('input', function () {
        $('#idea-count').text($(this).val().length);
    });

    // Update visible member blocks when team size changes
    $teamSize.on('change', updateMemberBlocks);

    // Clear field error on user input/change
    $form.on('input change', 'input, select, textarea', function () {
        const name = $(this).attr('name');
        if (!name) {
            return;
        }
        if (name === 'skills[]') {
            setFieldError('skills', '');
        } else {
            setFieldError(name, '');
        }
    });

    // Clear form button
    $('#clear-btn').on('click', function () {
        $form[0].reset();
        clearAllErrors();
        $('#idea-count').text('0');
        updateMemberBlocks();
    });

    // Form submit via AJAX
    $form.on('submit', function (e) {
        e.preventDefault();

        const firstInvalid = validateForm();
        if (firstInvalid) {
            firstInvalid.focus();
            return;
        }

        $submitBtn.prop('disabled', true).text('Submitting...');

        $.ajax({
            url: $form.attr('action'),
            type: 'POST',
            data: $form.serialize(),
            dataType: 'json'
        })
        .done(function (response) {
            if (response && response.success) {
                renderReceipt(response);
                $formSection.prop('hidden', true);
                $resultSection.prop('hidden', false);
                window.scrollTo({ top: 0 });
            } else {
                $generalError.text('Registration could not be completed. Please review your entries.').prop('hidden', false);
            }
        })
        .fail(function (jqXHR) {
            if (jqXHR.status === 422 && jqXHR.responseJSON && jqXHR.responseJSON.errors) {
                let firstServerInvalid = null;
                $.each(jqXHR.responseJSON.errors, function (field, msg) {
                    setFieldError(field, msg);
                    if (!firstServerInvalid) {
                        const sel = field === 'skills'
                            ? '#skills-group input[type="checkbox"]'
                            : '[name="' + field + '"]';
                        firstServerInvalid = $(sel).first();
                    }
                });
                if (firstServerInvalid && firstServerInvalid.length) {
                    firstServerInvalid.focus();
                }
            } else {
                $generalError
                    .text('Network or server error occurred while submitting your registration. Please try again.')
                    .prop('hidden', false);
            }
        })
        .always(function () {
            $submitBtn.prop('disabled', false).text('Register team');
        });
    });

    // Receipt action buttons
    $('#edit-btn').on('click', function () {
        $resultSection.prop('hidden', true);
        $formSection.prop('hidden', false);
        window.scrollTo({ top: 0 });
    });

    $('#print-btn').on('click', function () {
        window.print();
    });

    $('#new-btn').on('click', function () {
        $form[0].reset();
        clearAllErrors();
        $('#idea-count').text('0');
        updateMemberBlocks();
        $resultSection.prop('hidden', true);
        $formSection.prop('hidden', false);
        window.scrollTo({ top: 0 });
    });

    // Initialize member block visibility on page load
    updateMemberBlocks();
});
