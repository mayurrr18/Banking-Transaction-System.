package com.bank.banking_system.service;

import com.bank.banking_system.model.Account;
import com.bank.banking_system.model.User;
import com.bank.banking_system.repository.AccountRepository;
import com.bank.banking_system.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Service
public class AccountService {

    private final AccountRepository accountRepository;
    private final UserRepository userRepository;

    @Autowired
    public AccountService(AccountRepository accountRepository, UserRepository userRepository) {
        this.accountRepository = accountRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public Account createAccount(Long userId, String accountType, BigDecimal initialBalance) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (initialBalance == null || initialBalance.compareTo(BigDecimal.ZERO) < 0) {
            throw new RuntimeException("Initial balance cannot be negative");
        }

        String accountNumber = generateUniqueAccountNumber();
        Account account = new Account(accountNumber, accountType, initialBalance, user);
        return accountRepository.save(account);
    }

    public List<Account> getAccountsByUserId(Long userId) {
        return accountRepository.findByUserId(userId);
    }

    public Account getAccountByNumber(String accountNumber) {
        return accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new RuntimeException("Account " + accountNumber + " not found"));
    }

    public Account getAccountById(Long accountId) {
        return accountRepository.findById(accountId)
                .orElseThrow(() -> new RuntimeException("Account not found"));
    }

    private String generateUniqueAccountNumber() {
        String number;
        do {
            long rawNumber = (long) (Math.random() * 9_000_000_000L) + 1_000_000_000L;
            number = String.valueOf(rawNumber);
        } while (accountRepository.existsByAccountNumber(number));
        return number;
    }
}
