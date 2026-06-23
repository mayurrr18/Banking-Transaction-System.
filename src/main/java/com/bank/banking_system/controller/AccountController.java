package com.bank.banking_system.controller;

import com.bank.banking_system.model.Account;
import com.bank.banking_system.model.User;
import com.bank.banking_system.service.AccountService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/accounts")
public class AccountController {

    private final AccountService accountService;

    @Autowired
    public AccountController(AccountService accountService) {
        this.accountService = accountService;
    }

    @PostMapping("/create")
    public ResponseEntity<?> createAccount(@RequestBody Map<String, Object> request, @AuthenticationPrincipal User user) {
        if (user == null) {
            Map<String, String> response = new HashMap<>();
            response.put("error", "Unauthorized access. Please log in first.");
            return new ResponseEntity<>(response, HttpStatus.UNAUTHORIZED);
        }

        try {
            String accountType = (String) request.get("accountType");
            BigDecimal initialBalance = BigDecimal.ZERO;
            if (request.get("initialBalance") != null) {
                initialBalance = new BigDecimal(request.get("initialBalance").toString());
            }

            Account account = accountService.createAccount(user.getId(), accountType, initialBalance);
            return new ResponseEntity<>(account, HttpStatus.CREATED);
        } catch (Exception e) {
            Map<String, String> response = new HashMap<>();
            response.put("error", e.getMessage());
            return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
        }
    }

    @GetMapping("/my-accounts")
    public ResponseEntity<?> getMyAccounts(@AuthenticationPrincipal User user) {
        if (user == null) {
            Map<String, String> response = new HashMap<>();
            response.put("error", "Unauthorized access. Please log in first.");
            return new ResponseEntity<>(response, HttpStatus.UNAUTHORIZED);
        }

        try {
            List<Account> accounts = accountService.getAccountsByUserId(user.getId());
            return new ResponseEntity<>(accounts, HttpStatus.OK);
        } catch (Exception e) {
            Map<String, String> response = new HashMap<>();
            response.put("error", e.getMessage());
            return new ResponseEntity<>(response, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @GetMapping("/details/{accountNumber}")
    public ResponseEntity<?> getAccountDetails(@PathVariable String accountNumber, @AuthenticationPrincipal User user) {
        if (user == null) {
            Map<String, String> response = new HashMap<>();
            response.put("error", "Unauthorized access. Please log in first.");
            return new ResponseEntity<>(response, HttpStatus.UNAUTHORIZED);
        }

        try {
            Account account = accountService.getAccountByNumber(accountNumber);
            if (!account.getUser().getId().equals(user.getId())) {
                Map<String, String> response = new HashMap<>();
                response.put("error", "Access Denied: You do not own this account.");
                return new ResponseEntity<>(response, HttpStatus.FORBIDDEN);
            }
            return new ResponseEntity<>(account, HttpStatus.OK);
        } catch (Exception e) {
            Map<String, String> response = new HashMap<>();
            response.put("error", e.getMessage());
            return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
        }
    }
}
