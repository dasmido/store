package com.cloudingenieur.store.controllers;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.List;

@Controller
public class GreetingController {

    @GetMapping("/greeting")
    public String greetings(@RequestParam(name="name", required = false, defaultValue = "World") String name, Model model) {
        model.addAttribute("name", name);
        model.addAttribute("pins", getPins());

        return "greeting";
    }

    @GetMapping("/greeting/feature/{featureId}")
    public String greetingFeature(
            @PathVariable("featureId") String featureId,
            @RequestParam(name="name", required = false, defaultValue = "World") String name,
            Model model) {
        model.addAttribute("name", name);
        model.addAttribute("selectedFeature", featureId);
        model.addAttribute("pins", getPins());
        return "greeting";
    }

    public List<String> getPins() {
        return List.of("pin1", "pin2", "pin3", "pin4", "pin5", "pin6", "pin7", "pin8", "pin9", "pin10");
    }
}
