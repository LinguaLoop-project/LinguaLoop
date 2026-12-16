package com.lingualoop.backend.common.validation;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class LetterAndDigitValidatorTest {

    private final LetterAndDigitValidator validator = new LetterAndDigitValidator();

    @Test
    void isValid_acceptsPasswordsWithLetterAndDigit_BR_TK_02() {
        assertThat(validator.isValid("abcdef12", null)).isTrue();
        assertThat(validator.isValid("PASS1234", null)).isTrue();
        assertThat(validator.isValid("pass phrase 1", null)).isTrue();
    }

    @Test
    void isValid_rejectsPasswordsMissingLetterOrDigit_BR_TK_02() {
        assertThat(validator.isValid("abcdefgh", null)).isFalse();
        assertThat(validator.isValid("12345678", null)).isFalse();
        assertThat(validator.isValid("pass phrase", null)).isFalse();
        assertThat(validator.isValid("!@#$%^&*", null)).isFalse();
    }

    @Test
    void isValid_defersNullBlankShortOrOverMaxBytesToDedicatedConstraints() {
        assertThat(validator.isValid(null, null)).isTrue();
        assertThat(validator.isValid("", null)).isTrue();
        assertThat(validator.isValid("        ", null)).isTrue();
        assertThat(validator.isValid("abc123", null)).isTrue();
        assertThat(validator.isValid("ế".repeat(40), null)).isTrue();
    }
}
