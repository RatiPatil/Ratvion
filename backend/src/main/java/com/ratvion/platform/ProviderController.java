package com.ratvion.platform;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;
@RestController
@RequestMapping("/api/providers")
class ProviderController {
 final JudgeWorker judge;final String aiUrl,aiToken;
 ProviderController(JudgeWorker judge,@Value("${ratvion.ai.url:}") String aiUrl,@Value("${ratvion.ai.token:}") String aiToken){this.judge=judge;this.aiUrl=aiUrl;this.aiToken=aiToken;}
 @GetMapping Map<String,Object> providers(){return Map.of("judgeConfigured",judge.configured(),"judgeMode",judge.mode(),"supportedLanguages",judge.languages(),"aiConfigured",!aiUrl.isBlank()&&!aiToken.isBlank());}
}
