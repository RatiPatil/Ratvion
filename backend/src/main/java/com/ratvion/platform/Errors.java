package com.ratvion.platform;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
@RestControllerAdvice
class Errors {
 @ExceptionHandler(DataIntegrityViolationException.class)
 ResponseEntity<Map<String,String>> conflict(){return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error","Record conflicts with an existing record or reference."));}
}
