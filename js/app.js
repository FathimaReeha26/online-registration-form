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
    const prefersReducedMotion = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let lastIdeaLength = 0;

    /**
     * Build a small white rocket SVG with a coral (#ff6b5b) flickering flame.
     */
    function createRocketSvg() {
        return '<svg class="rocket-svg" viewBox="0 0 32 42" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
            '<path d="M16 2C11.5 8 9.5 14.5 9.5 22.5H22.5C22.5 14.5 20.5 8 16 2Z" fill="#ffffff"/>' +
            '<path d="M9.5 18L5 25H9.5V18Z" fill="#e2e8f0"/>' +
            '<path d="M22.5 18L27 25H22.5V18Z" fill="#e2e8f0"/>' +
            '<circle cx="16" cy="14" r="2.6" fill="#2b2d6e"/>' +
            '<rect x="13" y="22.5" width="6" height="2.5" rx="1" fill="#cbd5e1"/>' +
            '<path class="rocket-flame" d="M13 25.5C13 25.5 11.5 31 16 37C20.5 31 19 25.5 19 25.5H13Z" fill="#ff6b5b"/>' +
            '</svg>';
    }

    /**
     * Trigger a full-screen explosion effect from the center of the viewport
     * with flash, 3 concentric shockwaves, 80 radial particles, and heavy screen shake.
     */
    function triggerScreenExplosion() {
        if (prefersReducedMotion) {
            return;
        }
        const x = Math.round(window.innerWidth / 2);
        const y = Math.round(window.innerHeight / 2);
        const maxDist = Math.max(window.innerWidth, window.innerHeight) * 0.85;
        const colors = ['#ff6b5b', '#818cf8', '#fbbf24', '#ffffff', '#f87171', '#f97316'];

        const $flash = $('<div class="screen-flash no-print" aria-hidden="true"></div>');
        $('body').append($flash).addClass('screen-explode-shake');

        const shockwaves = [];
        [0, 110, 220].forEach(function (delay, idx) {
            setTimeout(function () {
                const $sw = $('<div class="screen-shockwave no-print" aria-hidden="true"></div>').css({
                    left: x + 'px',
                    top: y + 'px',
                    borderColor: idx === 1 ? '#fbbf24' : (idx === 2 ? '#818cf8' : '#ff6b5b')
                });
                shockwaves.push($sw);
                $('body').append($sw);
            }, delay);
        });

        const particles = [];
        const totalParticles = 80;
        for (let i = 0; i < totalParticles; i++) {
            const angle = (Math.PI * 2 * i) / totalParticles + (Math.random() - 0.5) * 0.3;
            const dist = 120 + Math.random() * maxDist;
            const dx = Math.cos(angle) * dist;
            const dy = Math.sin(angle) * dist;
            const size = 8 + Math.random() * 16;
            const color = colors[i % colors.length];
            const $p = $('<div class="explosion-particle no-print" aria-hidden="true"></div>').css({
                left: x + 'px',
                top: y + 'px',
                backgroundColor: color,
                '--dx': dx.toFixed(1) + 'px',
                '--dy': dy.toFixed(1) + 'px',
                '--rot': Math.round(Math.random() * 720 - 360) + 'deg',
                '--size': size.toFixed(1) + 'px',
                '--radius': i % 3 === 0 ? '2px' : '50%'
            });
            particles.push($p);
            $('body').append($p);
        }

        setTimeout(function () {
            $('body').removeClass('screen-explode-shake');
        }, 650);

        setTimeout(function () {
            $flash.remove();
            shockwaves.forEach(function ($sw) { $sw.remove(); });
            particles.forEach(function ($p) { $p.remove(); });
        }, 1150);
    }

    /**
     * Add the interactive bobbing rocket to the top-right corner of the header.
     * Clicking launches it up, brings it diving back down, and explodes the full screen.
     */
    function initHeaderRocket() {
        const $header = $('.page-header, .page-head').first();
        if (!$header.length || prefersReducedMotion) {
            return;
        }
        const $rocketBtn = $('<button type="button" class="header-rocket no-print" aria-label="Launch header rocket"></button>');
        $rocketBtn.html(createRocketSvg());

        let isAnimating = false;
        $rocketBtn.on('click', function () {
            if (isAnimating) {
                return;
            }
            isAnimating = true;
            $rocketBtn.removeClass('is-returning').addClass('is-launched');

            // Dive back down toward screen center after takeoff
            setTimeout(function () {
                $header.css('overflow', 'visible');
                $rocketBtn.removeClass('is-launched').addClass('is-returning');
            }, 600);

            // Impact & full-screen explosion
            setTimeout(function () {
                $rocketBtn.css('opacity', '0');
                triggerScreenExplosion();
            }, 1150);

            // Reset rocket back to bobbing state
            setTimeout(function () {
                $header.css('overflow', '');
                $rocketBtn.removeClass('is-launched is-returning').css('opacity', '');
                isAnimating = false;
            }, 2350);
        });
        $header.append($rocketBtn);
    }

    /**
     * Launch a small rocket upward from the submit button and remove after 700ms.
     */
    function launchSubmitRocket() {
        if (prefersReducedMotion) {
            return;
        }
        const rect = $submitBtn[0].getBoundingClientRect();
        const $rocket = $('<div class="submit-rocket no-print" aria-hidden="true"></div>')
            .html(createRocketSvg())
            .css({
                left: (rect.left + rect.width / 2) + 'px',
                top: (rect.top - 10) + 'px'
            });
        $('body').append($rocket);
        setTimeout(function () {
            $rocket.remove();
        }, 700);
    }

    /**
     * Fly a small rocket once from left to right across the receipt's top coral border over 1.2s.
     */
    function launchReceiptRocket() {
        if (prefersReducedMotion) {
            return;
        }
        $resultSection.find('.receipt-rocket').remove();
        const flyDistance = Math.max(200, ($resultSection.outerWidth() || 760) - 26);
        const $rocket = $('<div class="receipt-rocket no-print" aria-hidden="true"></div>')
            .html(createRocketSvg())
            .css('--receipt-fly-distance', flyDistance + 'px');
        $resultSection.append($rocket);
        setTimeout(function () {
            $rocket.remove();
        }, 1200);
    }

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
     * Trigger horizontal shake animation on an invalid field for 400ms.
     */
    function triggerShake($el) {
        if (!$el.length || prefersReducedMotion) {
            return;
        }
        $el.removeClass('shake');
        // Force reflow so consecutive shakes replay cleanly
        void $el[0].offsetWidth;
        $el.addClass('shake');
        setTimeout(function () {
            $el.removeClass('shake');
        }, 400);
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
            const $shakeTarget = fieldName === 'skills' ? $('#skills-group') : $inputEl;
            triggerShake($shakeTarget);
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
        $('.shake').removeClass('shake');
        $generalError.prop('hidden', true).text('');
    }

    /**
     * Smoothly scroll to the top of a target element.
     */
    function smoothScrollTo($target) {
        if (!$target.length) {
            return;
        }
        const top = Math.max(0, $target.offset().top - 20);
        if (prefersReducedMotion) {
            window.scrollTo(0, top);
        } else {
            $('html, body').stop(true).animate({ scrollTop: top }, 400);
        }
    }

    /**
     * Show or hide member blocks based on selected team size (2, 3, or 4).
     * Uses slideDown/slideUp over 250ms when animate=true.
     */
    function updateMemberBlocks(animate) {
        const size = parseInt($teamSize.val(), 10) || 2;
        const duration = (animate && !prefersReducedMotion) ? 250 : 0;

        $('.member-block').each(function () {
            const $block = $(this);
            const memberNum = parseInt($block.data('member'), 10);
            const shouldShow = memberNum <= size;

            if (shouldShow) {
                if ($block.prop('hidden') || !$block.is(':visible')) {
                    if (duration > 0) {
                        $block.prop('hidden', false).hide().slideDown(duration);
                    } else {
                        $block.prop('hidden', false).show();
                    }
                }
            } else {
                // Clear errors on hidden member fields
                setFieldError('member' + memberNum + '_name', '');
                setFieldError('member' + memberNum + '_email', '');
                setFieldError('member' + memberNum + '_skills', '');

                if (!$block.prop('hidden')) {
                    if (duration > 0) {
                        $block.stop(true, true).slideUp(duration, function () {
                            $block.prop('hidden', true);
                        });
                    } else {
                        $block.hide().prop('hidden', true);
                    }
                }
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

    /**
     * Transition from form view to receipt view (250ms fadeOut -> 400ms fadeIn).
     */
    function showReceiptView() {
        const outDuration = prefersReducedMotion ? 0 : 250;
        const inDuration = prefersReducedMotion ? 0 : 400;

        $formSection.fadeOut(outDuration, function () {
            $formSection.prop('hidden', true);
            $resultSection
                .prop('hidden', false)
                .removeClass('is-revealed')
                .hide()
                .addClass('is-revealed')
                .attr('tabindex', '-1')
                .fadeIn(inDuration, function () {
                    $resultSection.focus({ preventScroll: true });
                    smoothScrollTo($resultSection);
                    launchReceiptRocket();
                });
        });
    }

    /**
     * Transition from receipt view back to form view.
     */
    function showFormView() {
        const outDuration = prefersReducedMotion ? 0 : 250;
        const inDuration = prefersReducedMotion ? 0 : 400;

        $resultSection.fadeOut(outDuration, function () {
            $resultSection.prop('hidden', true).removeClass('is-revealed');
            $formSection.prop('hidden', false).hide().fadeIn(inDuration, function () {
                smoothScrollTo($formSection);
            });
        });
    }

    // Live character counter for project idea with brief scale bump at limit
    $('#project_idea').on('input', function () {
        const len = $(this).val().length;
        const $counter = $('#idea-count');
        $counter.text(len);

        if (len >= 300 && lastIdeaLength < 300 && !prefersReducedMotion) {
            $counter.removeClass('limit-bump');
            void $counter[0].offsetWidth;
            $counter.addClass('limit-bump');
            setTimeout(function () {
                $counter.removeClass('limit-bump');
            }, 260);
        }
        lastIdeaLength = len;
    });

    // Animate member block visibility when team size changes
    $teamSize.on('change', function () {
        updateMemberBlocks(true);
    });

    // Pulse skill chip on check
    $('#skills-group').on('change', 'input[type="checkbox"]', function () {
        const $label = $(this).closest('.checkbox-item');
        if ($(this).is(':checked')) {
            $label.removeClass('is-checked');
            void $label[0].offsetWidth;
            $label.addClass('is-checked');
            setTimeout(function () {
                $label.removeClass('is-checked');
            }, 260);
        } else {
            $label.removeClass('is-checked');
        }
    });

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
        $('#idea-count').text('0').removeClass('limit-bump');
        lastIdeaLength = 0;
        updateMemberBlocks(false);
    });

    // Form submit via AJAX
    $form.on('submit', function (e) {
        e.preventDefault();

        const firstInvalid = validateForm();
        if (firstInvalid) {
            firstInvalid.focus();
            return;
        }

        $submitBtn.prop('disabled', true).addClass('loading').text('Launching...');
        launchSubmitRocket();

        $.ajax({
            url: $form.attr('action'),
            type: 'POST',
            data: $form.serialize(),
            dataType: 'json'
        })
        .done(function (response) {
            if (response && response.success) {
                renderReceipt(response);
                showReceiptView();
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
            $submitBtn.prop('disabled', false).removeClass('loading').text('Register team');
        });
    });

    // Receipt action buttons
    $('#edit-btn').on('click', function () {
        showFormView();
    });

    $('#print-btn').on('click', function () {
        window.print();
    });

    $('#new-btn').on('click', function () {
        $form[0].reset();
        clearAllErrors();
        $('#idea-count').text('0').removeClass('limit-bump');
        lastIdeaLength = 0;
        updateMemberBlocks(false);
        showFormView();
    });

    // Initialize member block visibility and header rocket on page load
    updateMemberBlocks(false);
    initHeaderRocket();
});
