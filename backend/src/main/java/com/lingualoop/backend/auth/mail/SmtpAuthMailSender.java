package com.lingualoop.backend.auth.mail;

import java.io.UnsupportedEncodingException;
import java.util.Locale;
import java.util.Set;

import org.springframework.context.MessageSource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;

import com.lingualoop.backend.config.AuthProperties;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;

/**
 * Gửi thư xác thực & đặt lại mật khẩu qua SMTP (Mailpit ở local) dạng {@code multipart/alternative}
 * gồm bản HTML có nút bấm CTA nổi bật và bản văn bản thuần dự phòng (#154).
 */
@Component
@RequiredArgsConstructor
public class SmtpAuthMailSender implements AuthMailSender {

    private static final String DEFAULT_LANGUAGE = "vi";
    private static final Set<String> SUPPORTED_LANGUAGES = Set.of("vi", "en");
    private static final String SENDER_NAME = "LinguaLoop";

    private final JavaMailSender javaMailSender;
    private final MessageSource messageSource;
    private final AuthProperties authProperties;

    @Override
    public void sendVerifyEmail(String to, String uiLanguage, String rawToken) {
        Locale locale = localeOf(uiLanguage);
        String link = baseUrl() + "/verify-email?token=" + rawToken;
        String hours = String.valueOf(authProperties.verifyTtl().toHours());

        sendTemplated(to, "auth.mail.verify", link, hours, locale);
    }

    @Override
    public void sendResetPassword(String to, String uiLanguage, String rawToken, boolean hasPassword) {
        Locale locale = localeOf(uiLanguage);
        String link = baseUrl() + "/reset-password?token=" + rawToken;
        String minutes = String.valueOf(authProperties.resetTtl().toMinutes());
        String key = hasPassword ? "auth.mail.reset" : "auth.mail.reset.noPassword";

        sendTemplated(to, key, link, minutes, locale);
    }

    private void sendTemplated(String to, String keyPrefix, String link, String ttlValue, Locale locale) {
        String subject = msg(keyPrefix + ".subject", null, locale);
        String plainText = msg(keyPrefix + ".body", new Object[] { link, ttlValue }, locale);
        String htmlBody = buildHtml(
                locale.getLanguage(),
                subject,
                msg("auth.mail.greeting", null, locale),
                msg(keyPrefix + ".intro", null, locale),
                msg(keyPrefix + ".cta", null, locale),
                link,
                msg(keyPrefix + ".note", new Object[] { ttlValue }, locale),
                msg("auth.mail.fallback", null, locale));
        send(to, subject, plainText, htmlBody);
    }

    private String msg(String key, Object[] args, Locale locale) {
        return messageSource.getMessage(key, args, locale);
    }

    private static String escapeUtf8(String value) {
        return HtmlUtils.htmlEscape(value, "UTF-8");
    }

    private static String buildHtml(String lang, String heading, String greeting, String intro, String ctaLabel,
            String link, String note, String fallbackLabel) {
        String safeLang = escapeUtf8(lang);
        String safeHeading = escapeUtf8(heading);
        String safeGreeting = escapeUtf8(greeting);
        String safeIntro = escapeUtf8(intro);
        String safeCta = escapeUtf8(ctaLabel);
        String safeLink = escapeUtf8(link);
        String safeNote = escapeUtf8(note);
        String safeFallback = escapeUtf8(fallbackLabel);

        return """
                <!DOCTYPE html>
                <html lang="%s">
                <body style="margin:0;padding:24px;background-color:#f4f4f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#18181b;">
                  <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background-color:#ffffff;border:1px solid #e4e4e7;border-radius:12px;overflow:hidden;">
                    <tr>
                      <td style="padding:24px 28px 12px 28px;">
                        <div style="font-size:13px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#6366f1;">LinguaLoop</div>
                        <h1 style="margin:8px 0 0 0;font-size:20px;line-height:1.35;color:#18181b;">%s</h1>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:8px 28px 24px 28px;font-size:15px;line-height:1.6;color:#3f3f46;">
                        <p style="margin:0 0 12px 0;">%s</p>
                        <p style="margin:0 0 22px 0;">%s</p>
                        <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 22px 0;">
                          <tr>
                            <td style="border-radius:8px;background-color:#6366f1;">
                              <a href="%s" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 24px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;">%s</a>
                            </td>
                          </tr>
                        </table>
                        <p style="margin:0 0 16px 0;font-size:13px;color:#52525b;">%s</p>
                        <p style="margin:0 0 6px 0;font-size:12px;color:#71717a;">%s</p>
                        <p style="margin:0;font-size:12px;word-break:break-all;">
                          <a href="%s" style="color:#4f46e5;text-decoration:underline;">%s</a>
                        </p>
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """.formatted(safeLang, safeHeading, safeGreeting, safeIntro, safeLink, safeCta, safeNote, safeFallback,
                safeLink, safeLink);
    }

    private static Locale localeOf(String uiLanguage) {
        return Locale.forLanguageTag(SUPPORTED_LANGUAGES.contains(uiLanguage) ? uiLanguage : DEFAULT_LANGUAGE);
    }

    private String baseUrl() {
        String url = authProperties.frontendUrl();
        return url.endsWith("/") ? url.substring(0, url.length() - 1) : url;
    }

    private void send(String to, String subject, String plainText, String htmlBody) {
        try {
            MimeMessage message = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(authProperties.mailFrom(), SENDER_NAME);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(plainText, htmlBody);
            javaMailSender.send(message);
        } catch (MessagingException | UnsupportedEncodingException e) {
            throw new IllegalStateException("Could not build mail to " + to, e);
        }
    }
}
