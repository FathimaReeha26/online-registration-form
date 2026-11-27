$(document).ready(function () {
    const $form = $('#registration-form');
    const $formSection = $('#form-section');
    const $resultSection = $('#result-section');
    const $resultContent = $('#result-content');
    const $formAlert = $('#form-alert');
    const $submitBtn = $('#submit-btn');

    /**
     * Escape HTML special characters to prevent XSS when rendering user values.
     */
    function escapeHtml(text) {
        if (text === null || text === undefined) {
            return '';
        }
        return String(text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    /**
     * Show or clear an inline error message for a field.
     */
    function setFieldError(fieldName, message) {
        const $msg = $('.error-msg[data-for="' + fieldName + '"]');
        const $input = $('[name="' + fieldName + '"]');

        if (message) {
            $msg.text(message).addClass('visible');
            if ($input.attr('type') !== 'radio' && $input.attr('type') !== 'checkbox') {
                $input.addClass('input-error');
            }
        } else {
            $msg.text('').removeClass('visible');
            $input.removeClass('input-error');
        }
    }

    /**
     * Clear all validation errors and banner alerts.
     */
    function clearAllErrors() {
        $('.error-msg').text('').removeClass('visible');
        $('.input-error').removeClass('input-error');
        $formAlert.hide().text('');
    }

    /**
     * Validate all required form fields on the client side.
     */
    function validateForm() {
        clearAllErrors();
        let isValid = true;

        const fullName = $.trim($('#full_name').val());
        const email = $.trim($('#email').val());
        const phone = $.trim($('#phone').val());
        const dob = $.trim($('#dob').val());
        const gender = $('input[name="gender"]:checked').val();
        const program = $.trim($('#program').val());
        const qualification = $.trim($('#qualification').val());
        const studyMode = $('input[name="study_mode"]:checked').val();
        const address = $.trim($('#address').val());
        const city = $.trim($('#city').val());
        const postalCode = $.trim($('#postal_code').val());
        const termsChecked = $('#terms').is(':checked');

        if (fullName.length < 2) {
            setFieldError('full_name', 'Please enter your full name (at least 2 characters).');
            isValid = false;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            setFieldError('email', 'Please enter a valid email address.');
            isValid = false;
        }

        const phoneRegex = /^[+]?[\d\s\-()]{7,20}$/;
        if (!phoneRegex.test(phone)) {
            setFieldError('phone', 'Please enter a valid phone number (7-20 digits).');
            isValid = false;
        }

        if (!dob) {
            setFieldError('dob', 'Please select your date of birth.');
            isValid = false;
        } else {
            const birthDate = new Date(dob);
            const today = new Date();
            if (birthDate >= today) {
                setFieldError('dob', 'Date of birth must be in the past.');
                isValid = false;
            }
        }

        if (!gender) {
            setFieldError('gender', 'Please select your gender.');
            isValid = false;
        }

        if (!program) {
            setFieldError('program', 'Please select a program or course.');
            isValid = false;
        }

        if (!qualification) {
            setFieldError('qualification', 'Please select your highest qualification.');
            isValid = false;
        }

        if (!studyMode) {
            setFieldError('study_mode', 'Please choose a preferred study mode.');
            isValid = false;
        }

        if (address.length < 5) {
            setFieldError('address', 'Please enter your street address.');
            isValid = false;
        }

        if (city.length < 2) {
            setFieldError('city', 'Please enter your city.');
            isValid = false;
        }

        if (postalCode.length < 3) {
            setFieldError('postal_code', 'Please enter a valid postal / ZIP code.');
            isValid = false;
        }

        if (!termsChecked) {
            setFieldError('terms', 'You must confirm the declaration before submitting.');
            isValid = false;
        }

        return isValid;
    }

    /**
     * Build the formatted HTML summary from the PHP JSON response data.
     */
    function renderApplicationSummary(data) {
        const interestsHtml = (data.interests && data.interests.length > 0)
            ? '<div class="tag-list">' +
              data.interests.map(function (item) {
                  return '<span class="tag">' + escapeHtml(item) + '</span>';
              }).join('') +
              '</div>'
            : '<em>None selected</em>';

        const statementHtml = data.statement
            ? escapeHtml(data.statement).replace(/\n/g, '<br>')
            : '<em>Not provided</em>';

        return `
            <div class="summary-block">
                <h3>Personal Information</h3>
                <table class="summary-table">
                    <tr><th>Full Name</th><td>${escapeHtml(data.full_name)}</td></tr>
                    <tr><th>Email Address</th><td>${escapeHtml(data.email)}</td></tr>
                    <tr><th>Phone Number</th><td>${escapeHtml(data.phone)}</td></tr>
                    <tr><th>Date of Birth</th><td>${escapeHtml(data.dob)}</td></tr>
                    <tr><th>Gender</th><td>${escapeHtml(data.gender)}</td></tr>
                </table>
            </div>

            <div class="summary-block">
                <h3>Program &amp; Academic Details</h3>
                <table class="summary-table">
                    <tr><th>Program / Course</th><td>${escapeHtml(data.program)}</td></tr>
                    <tr><th>Highest Qualification</th><td>${escapeHtml(data.qualification)}</td></tr>
                    <tr><th>Preferred Study Mode</th><td>${escapeHtml(data.study_mode)}</td></tr>
                    <tr><th>Areas of Interest</th><td>${interestsHtml}</td></tr>
                </table>
            </div>

            <div class="summary-block">
                <h3>Address &amp; Statement</h3>
                <table class="summary-table">
                    <tr><th>Street Address</th><td>${escapeHtml(data.address)}</td></tr>
                    <tr><th>City</th><td>${escapeHtml(data.city)}</td></tr>
                    <tr><th>Postal / ZIP Code</th><td>${escapeHtml(data.postal_code)}</td></tr>
                    <tr><th>Statement of Purpose</th><td>${statementHtml}</td></tr>
                    <tr><th>Submitted On</th><td>${escapeHtml(data.submitted_at)}</td></tr>
                </table>
            </div>
        `;
    }

    // Live character counter for Statement of Purpose
    $('#statement').on('input', function () {
        $('#statement-count').text($(this).val().length);
    });

    // Clear individual field error when user edits the field
    $form.on('input change', 'input, select, textarea', function () {
        const name = $(this).attr('name');
        if (name) {
            const cleanName = name.replace('[]', '');
            setFieldError(cleanName, '');
        }
    });

    // Reset button clears errors and counter
    $('#reset-btn').on('click', function () {
        clearAllErrors();
        $('#statement-count').text('0');
    });

    // Form submission via jQuery AJAX to submit.php
    $form.on('submit', function (e) {
        e.preventDefault();

        if (!validateForm()) {
            const $firstError = $('.error-msg.visible').first();
            if ($firstError.length) {
                $('html, body').animate({
                    scrollTop: $firstError.offset().top - 100
                }, 300);
            }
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
            if (response && response.status === 'success') {
                $('#res-ref-id').text(response.reference_id);
                $resultContent.html(renderApplicationSummary(response.data));

                $formSection.fadeOut(200, function () {
                    $resultSection.fadeIn(250);
                    $('html, body').animate({ scrollTop: 0 }, 250);
                });
            } else {
                if (response && response.errors) {
                    $.each(response.errors, function (field, msg) {
                        setFieldError(field, msg);
                    });
                }
                const errText = (response && response.message)
                    ? response.message
                    : 'Please correct the highlighted errors and try again.';
                $formAlert.text(errText).fadeIn(200);
            }
        })
        .fail(function () {
            $formAlert
                .text('Unable to reach the PHP server. Please ensure this app is served via PHP (e.g., php -S localhost:8000 or XAMPP/WAMP).')
                .fadeIn(200);
        })
        .always(function () {
            $submitBtn.prop('disabled', false).text('Submit Application');
        });
    });

    // Print / Save as PDF button
    $('#print-btn').on('click', function () {
        window.print();
    });

    // Submit Another Application button
    $('#new-app-btn').on('click', function () {
        $form[0].reset();
        clearAllErrors();
        $('#statement-count').text('0');
        $resultSection.fadeOut(200, function () {
            $formSection.fadeIn(250);
            $('html, body').animate({ scrollTop: 0 }, 250);
        });
    });
});
